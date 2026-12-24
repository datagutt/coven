// The window, as far as the UI library leaves it out: the right mouse button, a frame where the
// desktop draws none, whether it is minimised, and bringing it to the front.
#define _GNU_SOURCE
#include "coven_linux.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <wayland-client.h>
#include <xcb/xcb.h>
#include <xkbcommon/xkbcommon.h>

// The library's window under Wayland, or NULL.
static struct wl_proxy *toplevel = NULL;

// ---- X11

static xcb_connection_t *x11 = NULL;
static xcb_window_t x11_window = XCB_NONE;
static xcb_atom_t net_state = XCB_NONE, net_hidden = XCB_NONE;
static bool minimised = false;

static xcb_atom_t atom(xcb_connection_t *c, const char *name) {
    xcb_intern_atom_reply_t *r = xcb_intern_atom_reply(c, xcb_intern_atom(c, 0, (uint16_t)strlen(name), name), NULL);
    xcb_atom_t a = r != NULL ? r->atom : XCB_NONE;
    free(r);
    return a;
}

static void x11_look(void) {
    xcb_get_property_reply_t *r = xcb_get_property_reply(x11, xcb_get_property(x11, 0, x11_window, net_state, XCB_ATOM_ATOM, 0, 32), NULL);
    if (r == NULL) return;
    minimised = false;
    if (r->format == 32) {
        const xcb_atom_t *all = xcb_get_property_value(r);
        for (int i = 0; i < xcb_get_property_value_length(r) / 4; i++) if (all[i] == net_hidden) minimised = true;
    }
    free(r);
}

// The library drops the right button, but passes on a left click with Super held, which our menu
// takes for a right-click as it does a Control-click on a Mac.
REAL(xcb_poll_for_event)
xcb_generic_event_t *our_xcb_poll_for_event(xcb_connection_t *c) INSTEAD_OF(xcb_poll_for_event);
xcb_generic_event_t *our_xcb_poll_for_event(xcb_connection_t *c) {
    xcb_generic_event_t *e = real_xcb_poll_for_event(c);
    if (e == NULL) return NULL;
    uint8_t type = e->response_type & 0x7f;
    if (type == XCB_BUTTON_PRESS || type == XCB_BUTTON_RELEASE) {
        xcb_button_press_event_t *b = (xcb_button_press_event_t *)e;
        if (b->detail == 3) { b->detail = 1; b->state |= XCB_MOD_MASK_4; }
    } else if (type == XCB_MAP_NOTIFY && x11_window == XCB_NONE) {
        x11 = c;
        toplevel = NULL;
        x11_window = ((xcb_map_notify_event_t *)e)->window;
        net_state = atom(c, "_NET_WM_STATE");
        net_hidden = atom(c, "_NET_WM_STATE_HIDDEN");
    } else if (type == XCB_PROPERTY_NOTIFY && x11_window != XCB_NONE) {
        const xcb_property_notify_event_t *p = (const xcb_property_notify_event_t *)e;
        if (p->window == x11_window && p->atom == net_state) x11_look();
    }
    return e;
}

// How large the desktop wants things to be, in thousandths. The library asks under Wayland only.
uint32_t coven_window_scale(void) {
    int n = 0;
    if (toplevel != NULL) return 1000;
    xcb_connection_t *c = xcb_connect(NULL, &n);
    uint32_t scale = 1000;
    if (xcb_connection_has_error(c) == 0) {
        xcb_screen_iterator_t s = xcb_setup_roots_iterator(xcb_get_setup(c));
        while (n-- > 0 && s.rem > 1) xcb_screen_next(&s);
        xcb_get_property_reply_t *r = xcb_get_property_reply(c, xcb_get_property(c, 0, s.data->root, XCB_ATOM_RESOURCE_MANAGER, XCB_ATOM_STRING, 0, 16384), NULL);
        int len = r != NULL ? xcb_get_property_value_length(r) : 0;
        char *all = len > 0 ? strndup(xcb_get_property_value(r), (size_t)len) : NULL;
        const char *at = all != NULL ? strstr(all, "Xft.dpi:") : NULL;
        double dpi = at != NULL ? strtod(at + 8, NULL) : 0;
        if (dpi > 96 && dpi < 1000) scale = (uint32_t)lround(dpi / 96 * 1000);
        free(all);
        free(r);
    }
    xcb_disconnect(c);
    return scale;
}

// ---- Wayland

enum { BUTTON_LEFT = 0x110, BUTTON_RIGHT = 0x111 };
// Requests, states and edges of xdg_toplevel.
enum { TOP_MOVE = 5, TOP_RESIZE = 6, TOP_MAXIMISE = 9, TOP_UNMAXIMISE = 10, TOP_MINIMISE = 13 };
enum { STATE_MAXIMISED = 1, STATE_FULL = 2 };
enum { EDGE_TOP = 1, EDGE_BOTTOM = 2, EDGE_LEFT = 4, EDGE_RIGHT = 8 };
enum { SERVER_SIDE = 2 };
// How near an edge the pointer must be to take hold of it.
static const double EDGE = 5;

static struct wl_proxy *seat = NULL, *surface = NULL;
static bool framed = false, maximised = false, filling = false;
static double wide = 0, tall = 0, at_x = 0, at_y = 0;
static uint32_t pressed = 0;

static struct wl_pointer_listener pointer_theirs, pointer_ours;
static void (*configure_theirs)(void *, struct wl_proxy *, int32_t, int32_t, struct wl_array *) = NULL;

// The library asks which keys are held while it handles a button. During a right-click the answer
// for Super is yes, for the same reason as above.
static bool right = false;
REAL(xkb_state_mod_name_is_active)
int our_xkb_state_mod_name_is_active(struct xkb_state *s, const char *name, enum xkb_state_component c) INSTEAD_OF(xkb_state_mod_name_is_active);
int our_xkb_state_mod_name_is_active(struct xkb_state *s, const char *name, enum xkb_state_component c) {
    if (right && strcmp(name, XKB_MOD_NAME_LOGO) == 0) return 1;
    return real_xkb_state_mod_name_is_active(s, name, c);
}

static void entered(void *d, struct wl_pointer *p, uint32_t serial, struct wl_surface *s, wl_fixed_t x, wl_fixed_t y) {
    at_x = wl_fixed_to_double(x); at_y = wl_fixed_to_double(y);
    pointer_theirs.enter(d, p, serial, s, x, y);
}

static void moved(void *d, struct wl_pointer *p, uint32_t time, wl_fixed_t x, wl_fixed_t y) {
    at_x = wl_fixed_to_double(x); at_y = wl_fixed_to_double(y);
    pointer_theirs.motion(d, p, time, x, y);
}

static uint32_t edges(void) {
    if (framed || maximised || filling || toplevel == NULL || wide <= 0) return 0;
    return (at_y < EDGE ? EDGE_TOP : at_y > tall - EDGE ? EDGE_BOTTOM : 0) | (at_x < EDGE ? EDGE_LEFT : at_x > wide - EDGE ? EDGE_RIGHT : 0);
}

static void clicked(void *d, struct wl_pointer *p, uint32_t serial, uint32_t time, uint32_t button, uint32_t state) {
    bool down = state == WL_POINTER_BUTTON_STATE_PRESSED;
    if (down) pressed = serial;
    if (button == BUTTON_LEFT && down && edges() != 0) { wl_proxy_marshal(toplevel, TOP_RESIZE, seat, serial, edges()); return; }
    right = button == BUTTON_RIGHT;
    pointer_theirs.button(d, p, serial, time, right ? BUTTON_LEFT : button, state);
    right = false;
}

static void configured(void *d, struct wl_proxy *t, int32_t w, int32_t h, struct wl_array *states) {
    maximised = filling = false;
    const uint32_t *all = states->data;
    for (size_t i = 0; i < states->size / sizeof(uint32_t); i++) {
        if (all[i] == STATE_MAXIMISED) maximised = true;
        if (all[i] == STATE_FULL) filling = true;
    }
    configure_theirs(d, t, w, h, states);
}

static void decorated(void *d, struct wl_proxy *p, uint32_t mode) { (void)d; (void)p; framed = mode == SERVER_SIDE; }

REAL(wl_proxy_add_listener)
int our_wl_proxy_add_listener(struct wl_proxy *p, void (**listener)(void), void *data) INSTEAD_OF(wl_proxy_add_listener);
int our_wl_proxy_add_listener(struct wl_proxy *p, void (**listener)(void), void *data) {
    static void (*ours[2])(void);
    static void (*mode[1])(void) = { (void (*)(void))decorated };
    const char *class = wl_proxy_get_class(p);
    if (strcmp(class, "wl_pointer") == 0) {
        pointer_theirs = *(const struct wl_pointer_listener *)listener;
        pointer_ours = pointer_theirs;
        pointer_ours.enter = entered;
        pointer_ours.motion = moved;
        pointer_ours.button = clicked;
        listener = (void (**)(void))&pointer_ours;
    } else if (strcmp(class, "xdg_toplevel") == 0) {
        // The library asks for version 2, whose events are `configure` and `close`.
        toplevel = p;
        framed = false;
        configure_theirs = (void (*)(void *, struct wl_proxy *, int32_t, int32_t, struct wl_array *))listener[0];
        ours[0] = (void (*)(void))configured;
        ours[1] = listener[1];
        listener = ours;
    } else if (strcmp(class, "zxdg_toplevel_decoration_v1") == 0) {
        listener = mode;
    } else if (strcmp(class, "wl_seat") == 0) {
        seat = p;
    } else if (strcmp(class, "wl_surface") == 0) {
        surface = p;
    }
    return real_wl_proxy_add_listener(p, listener, data);
}

// xdg-activation, the one way to come to the front.
static const struct wl_interface *activation_types[] = { NULL, NULL, NULL, &wl_surface_interface };
static const struct wl_message activation_requests[] = {
    { "destroy", "", activation_types }, { "get_activation_token", "n", activation_types }, { "activate", "so", activation_types + 2 },
};
static const struct wl_interface activation_interface = { "xdg_activation_v1", 1, 3, activation_requests, 0, NULL };
static struct wl_proxy *activation = NULL;

static void offered(void *d, struct wl_registry *r, uint32_t name, const char *what, uint32_t version) {
    (void)d; (void)version;
    if (strcmp(what, activation_interface.name) == 0) activation = wl_registry_bind(r, name, &activation_interface, 1);
}
static void withdrawn(void *d, struct wl_registry *r, uint32_t name) { (void)d; (void)r; (void)name; }
static const struct wl_registry_listener registry_listener = { offered, withdrawn };

REAL(wl_display_connect)
struct wl_display *our_wl_display_connect(const char *name) INSTEAD_OF(wl_display_connect);
struct wl_display *our_wl_display_connect(const char *name) {
    struct wl_display *d = real_wl_display_connect(name);
    struct wl_registry *r = d != NULL ? wl_display_get_registry(d) : NULL;
    // The library asks for the same soon after, and hears the answers to both.
    if (r != NULL) wl_registry_add_listener(r, &registry_listener, NULL);
    return d;
}

// ---- Both

void coven_window_start(void) {}
// Neither system tells whether something else covers the window.
uint32_t coven_window_visible(void) { return 1; }
uint32_t coven_window_open(void) { return !minimised; }
// Only asked for the window's buttons, which are ours to draw or nobody's.
uint32_t coven_window_full(void) { return 0; }
void coven_right_clicks(void) {}

// 1 when we must draw the window's title bar, because the desktop doesn't. GNOME leaves it to the app
// under Wayland. `w` by `h` points is how large the window is.
uint32_t coven_window_bare(float w, float h) {
    wide = w; tall = h;
    return toplevel != NULL && !framed && !filling;
}

// What somebody did with our title bar.
void coven_window_act(uint32_t what) {
    enum { MOVE, MINIMISE, RESIZE };
    if (toplevel == NULL) return;
    if (what == MOVE && seat != NULL) wl_proxy_marshal(toplevel, TOP_MOVE, seat, pressed);
    if (what == MINIMISE) wl_proxy_marshal(toplevel, TOP_MINIMISE);
    if (what == RESIZE) wl_proxy_marshal(toplevel, maximised ? TOP_UNMAXIMISE : TOP_MAXIMISE);
}

void coven_window_forward(const char *token) {
    if (activation != NULL && surface != NULL && token[0] != 0) wl_proxy_marshal(activation, 2, token, surface);
    if (x11_window == XCB_NONE) return;
    xcb_get_geometry_reply_t *g = xcb_get_geometry_reply(x11, xcb_get_geometry(x11, x11_window), NULL);
    if (g == NULL) return;
    // 2 says the user asked for it, which window managers don't second-guess.
    xcb_client_message_event_t m = { .response_type = XCB_CLIENT_MESSAGE, .format = 32, .window = x11_window, .type = atom(x11, "_NET_ACTIVE_WINDOW"), .data.data32 = { 2 } };
    xcb_send_event(x11, 0, g->root, XCB_EVENT_MASK_SUBSTRUCTURE_REDIRECT | XCB_EVENT_MASK_SUBSTRUCTURE_NOTIFY, (const char *)&m);
    xcb_flush(x11);
    free(g);
}
