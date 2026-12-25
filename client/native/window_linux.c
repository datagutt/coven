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

// The app has a main window, number 0, and those that tabs have for themselves. The library opens each on
// a connection of its own.
enum { WINDOWS = 16 };
struct own {
    bool used;
    // Under Wayland: what the library gives its listeners, which tells its windows apart, and its things.
    void *whose;
    struct wl_display *display;
    struct wl_proxy *toplevel, *seat, *surface, *activation;
    bool framed, maximised, filling;
    double wide, tall, at_x, at_y;
    uint32_t pressed;
    struct wl_pointer_listener pointer_theirs;
    void (*configure_theirs)(void *, struct wl_proxy *, int32_t, int32_t, struct wl_array *);
    void (*close_theirs)(void *, struct wl_proxy *);
    // Under X11.
    xcb_connection_t *x11;
    xcb_window_t window;
    bool minimised;
};
// Those the app has numbered, and the one being opened.
static struct own owns[WINDOWS], coming;
// The one the app asks about.
static int64_t at = 0;

// ---- X11

static xcb_atom_t net_state = XCB_NONE, net_hidden = XCB_NONE;

static xcb_atom_t atom(xcb_connection_t *c, const char *name) {
    xcb_intern_atom_reply_t *r = xcb_intern_atom_reply(c, xcb_intern_atom(c, 0, (uint16_t)strlen(name), name), NULL);
    xcb_atom_t a = r != NULL ? r->atom : XCB_NONE;
    free(r);
    return a;
}

static struct own *x11_own(xcb_connection_t *c) {
    for (int i = 0; i < WINDOWS; i++) if (owns[i].used && owns[i].x11 == c) return &owns[i];
    return coming.x11 == c ? &coming : NULL;
}

static void x11_look(struct own *o) {
    xcb_get_property_reply_t *r = xcb_get_property_reply(o->x11, xcb_get_property(o->x11, 0, o->window, net_state, XCB_ATOM_ATOM, 0, 32), NULL);
    if (r == NULL) return;
    o->minimised = false;
    if (r->format == 32) {
        const xcb_atom_t *all = xcb_get_property_value(r);
        for (int i = 0; i < xcb_get_property_value_length(r) / 4; i++) if (all[i] == net_hidden) o->minimised = true;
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
    } else if (type == XCB_PROPERTY_NOTIFY) {
        const xcb_property_notify_event_t *p = (const xcb_property_notify_event_t *)e;
        struct own *o = x11_own(c);
        if (o != NULL && p->window == o->window && p->atom == net_state) x11_look(o);
    }
    return e;
}

// The library's window is the first on its connection. It may be hidden until it has its place.
REAL(xcb_create_window_aux_checked)
xcb_void_cookie_t our_xcb_create_window_aux_checked(xcb_connection_t *c, uint8_t depth, xcb_window_t w, xcb_window_t parent, int16_t x, int16_t y, uint16_t wide, uint16_t tall, uint16_t border, uint16_t class, xcb_visualid_t visual, uint32_t mask, const xcb_create_window_value_list_t *values) INSTEAD_OF(xcb_create_window_aux_checked);
xcb_void_cookie_t our_xcb_create_window_aux_checked(xcb_connection_t *c, uint8_t depth, xcb_window_t w, xcb_window_t parent, int16_t x, int16_t y, uint16_t wide, uint16_t tall, uint16_t border, uint16_t class, xcb_visualid_t visual, uint32_t mask, const xcb_create_window_value_list_t *values) {
    if (x11_own(c) == NULL) {
        coming = (struct own){ .x11 = c, .window = w };
        net_state = atom(c, "_NET_WM_STATE");
        net_hidden = atom(c, "_NET_WM_STATE_HIDDEN");
    }
    return real_xcb_create_window_aux_checked(c, depth, w, parent, x, y, wide, tall, border, class, visual, mask, values);
}

// How large the desktop wants things to be, in thousandths. The library asks under Wayland only.
uint32_t coven_window_scale(void) {
    int n = 0;
    if (owns[0].toplevel != NULL || coming.toplevel != NULL) return 1000;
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

// The window whose listeners get `whose`.
static struct own *own_of(void *whose) {
    for (int i = 0; i < WINDOWS; i++) if (owns[i].used && owns[i].whose == whose) return &owns[i];
    if (coming.whose == NULL) coming.whose = whose;
    return &coming;
}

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
    struct own *o = own_of(d);
    o->at_x = wl_fixed_to_double(x); o->at_y = wl_fixed_to_double(y);
    o->pointer_theirs.enter(d, p, serial, s, x, y);
}

static void moved(void *d, struct wl_pointer *p, uint32_t time, wl_fixed_t x, wl_fixed_t y) {
    struct own *o = own_of(d);
    o->at_x = wl_fixed_to_double(x); o->at_y = wl_fixed_to_double(y);
    o->pointer_theirs.motion(d, p, time, x, y);
}

static uint32_t edges(const struct own *o) {
    if (o->framed || o->maximised || o->filling || o->toplevel == NULL || o->wide <= 0) return 0;
    return (o->at_y < EDGE ? EDGE_TOP : o->at_y > o->tall - EDGE ? EDGE_BOTTOM : 0) | (o->at_x < EDGE ? EDGE_LEFT : o->at_x > o->wide - EDGE ? EDGE_RIGHT : 0);
}

static void clicked(void *d, struct wl_pointer *p, uint32_t serial, uint32_t time, uint32_t button, uint32_t state) {
    struct own *o = own_of(d);
    bool down = state == WL_POINTER_BUTTON_STATE_PRESSED;
    if (down) o->pressed = serial;
    if (button == BUTTON_LEFT && down && edges(o) != 0) { wl_proxy_marshal(o->toplevel, TOP_RESIZE, o->seat, serial, edges(o)); return; }
    right = button == BUTTON_RIGHT;
    o->pointer_theirs.button(d, p, serial, time, right ? BUTTON_LEFT : button, state);
    right = false;
}

static void configured(void *d, struct wl_proxy *t, int32_t w, int32_t h, struct wl_array *states) {
    struct own *o = own_of(d);
    o->maximised = o->filling = false;
    const uint32_t *all = states->data;
    for (size_t i = 0; i < states->size / sizeof(uint32_t); i++) {
        if (all[i] == STATE_MAXIMISED) o->maximised = true;
        if (all[i] == STATE_FULL) o->filling = true;
    }
    o->configure_theirs(d, t, w, h, states);
}

static void decorated(void *d, struct wl_proxy *p, uint32_t mode) { (void)p; own_of(d)->framed = mode == SERVER_SIDE; }

// The library asks for version 2 of a toplevel, whose events are `configure` and `close`.
static void closed(void *d, struct wl_proxy *t) { own_of(d)->close_theirs(d, t); }

REAL(wl_proxy_add_listener)
int our_wl_proxy_add_listener(struct wl_proxy *p, void (**listener)(void), void *data) INSTEAD_OF(wl_proxy_add_listener);
int our_wl_proxy_add_listener(struct wl_proxy *p, void (**listener)(void), void *data) {
    static void (*top[2])(void) = { (void (*)(void))configured, (void (*)(void))closed };
    static void (*mode[1])(void) = { (void (*)(void))decorated };
    const char *class = wl_proxy_get_class(p);
    if (strcmp(class, "wl_pointer") == 0) {
        struct own *o = own_of(data);
        o->pointer_theirs = *(const struct wl_pointer_listener *)listener;
        // All windows are the library's, so one set of these does for all.
        static struct wl_pointer_listener ours;
        ours = o->pointer_theirs;
        ours.enter = entered;
        ours.motion = moved;
        ours.button = clicked;
        listener = (void (**)(void))&ours;
    } else if (strcmp(class, "xdg_toplevel") == 0) {
        struct own *o = own_of(data);
        o->toplevel = p;
        o->framed = false;
        o->configure_theirs = (void (*)(void *, struct wl_proxy *, int32_t, int32_t, struct wl_array *))listener[0];
        o->close_theirs = (void (*)(void *, struct wl_proxy *))listener[1];
        listener = top;
    } else if (strcmp(class, "zxdg_toplevel_decoration_v1") == 0) {
        listener = mode;
    } else if (strcmp(class, "wl_seat") == 0) {
        own_of(data)->seat = p;
    } else if (strcmp(class, "wl_surface") == 0) {
        own_of(data)->surface = p;
    }
    return real_wl_proxy_add_listener(p, listener, data);
}

// xdg-activation, the one way to come to the front.
static const struct wl_interface *activation_types[] = { NULL, NULL, NULL, &wl_surface_interface };
static const struct wl_message activation_requests[] = {
    { "destroy", "", activation_types }, { "get_activation_token", "n", activation_types }, { "activate", "so", activation_types + 2 },
};
static const struct wl_interface activation_interface = { "xdg_activation_v1", 1, 3, activation_requests, 0, NULL };

static void offered(void *d, struct wl_registry *r, uint32_t name, const char *what, uint32_t version) {
    (void)d; (void)version;
    if (strcmp(what, activation_interface.name) == 0) coming.activation = wl_registry_bind(r, name, &activation_interface, 1);
}
static void withdrawn(void *d, struct wl_registry *r, uint32_t name) { (void)d; (void)r; (void)name; }
static const struct wl_registry_listener registry_listener = { offered, withdrawn };

REAL(wl_display_connect)
struct wl_display *our_wl_display_connect(const char *name) INSTEAD_OF(wl_display_connect);
struct wl_display *our_wl_display_connect(const char *name) {
    struct wl_display *d = real_wl_display_connect(name);
    coming = (struct own){ .display = d };
    struct wl_registry *r = d != NULL ? wl_display_get_registry(d) : NULL;
    // The library asks for the same soon after, and hears the answers to both.
    if (r != NULL) wl_registry_add_listener(r, &registry_listener, NULL);
    return d;
}

// ---- Both

void coven_window_at(int64_t n) { at = n >= 0 && n < WINDOWS ? n : 0; }
void coven_window_stop(int64_t n) { if (n >= 0 && n < WINDOWS) owns[n] = (struct own){ 0 }; }

// Call as soon as the window is open.
void coven_window_start(int64_t n, uint64_t handle) {
    (void)handle;
    coven_window_at(n);
    owns[at] = coming;
    owns[at].used = true;
    coming = (struct own){ 0 };
}

// Neither system tells whether something else covers the window.
uint32_t coven_window_visible(void) { return 1; }
uint32_t coven_window_open(void) { return !owns[at].minimised; }
// The library waits for one window, on whose connection the others' events don't come.
int32_t coven_window_fd(void) {
    if (owns[at].display != NULL && owns[at].toplevel != NULL) return wl_display_get_fd(owns[at].display);
    return owns[at].x11 != NULL ? xcb_get_file_descriptor(owns[at].x11) : -1;
}
// Only asked for the window's buttons, which are ours to draw or nobody's.
uint32_t coven_window_full(void) { return 0; }
void coven_right_clicks(void) {}

// 1 when we must draw the window's title bar, because the desktop doesn't. GNOME leaves it to the app
// under Wayland. `w` by `h` points is how large the window is.
uint32_t coven_window_bare(float w, float h) {
    owns[at].wide = w; owns[at].tall = h;
    return owns[at].toplevel != NULL && !owns[at].framed && !owns[at].filling;
}

// What somebody did with our title bar.
void coven_window_act(uint32_t what) {
    enum { MOVE, MINIMISE, RESIZE };
    const struct own *o = &owns[at];
    if (o->toplevel == NULL) return;
    if (what == MOVE && o->seat != NULL) wl_proxy_marshal(o->toplevel, TOP_MOVE, o->seat, o->pressed);
    if (what == MINIMISE) wl_proxy_marshal(o->toplevel, TOP_MINIMISE);
    if (what == RESIZE) wl_proxy_marshal(o->toplevel, o->maximised ? TOP_UNMAXIMISE : TOP_MAXIMISE);
}

static void x11_tell(const struct own *o, const char *what, const uint32_t data[5]) {
    xcb_get_geometry_reply_t *g = xcb_get_geometry_reply(o->x11, xcb_get_geometry(o->x11, o->window), NULL);
    if (g == NULL) return;
    xcb_client_message_event_t m = { .response_type = XCB_CLIENT_MESSAGE, .format = 32, .window = o->window, .type = atom(o->x11, what) };
    memcpy(m.data.data32, data, sizeof m.data.data32);
    xcb_send_event(o->x11, 0, g->root, XCB_EVENT_MASK_SUBSTRUCTURE_REDIRECT | XCB_EVENT_MASK_SUBSTRUCTURE_NOTIFY, (const char *)&m);
    xcb_flush(o->x11);
    free(g);
}

// 2 says the user asked for it, which window managers don't second-guess.
static void raise_it(const struct own *o) { if (o->x11 != NULL) x11_tell(o, "_NET_ACTIVE_WINDOW", (uint32_t[5]){ 2 }); }

void coven_window_forward(const char *token) {
    const struct own *o = &owns[0];
    if (o->activation != NULL && o->surface != NULL && token[0] != 0) wl_proxy_marshal(o->activation, 2, token, o->surface);
    raise_it(o);
}

// Under Wayland an app can't bring its own window to the front without a token from the desktop.
void coven_window_raise(void) { raise_it(&owns[at]); }

// ---- Where the windows are, in pixels from the corner of all screens. Wayland doesn't tell.

static bool x11_corner(const struct own *o, int32_t *x, int32_t *y) {
    xcb_get_geometry_reply_t *g = xcb_get_geometry_reply(o->x11, xcb_get_geometry(o->x11, o->window), NULL);
    xcb_translate_coordinates_reply_t *t = g != NULL ? xcb_translate_coordinates_reply(o->x11, xcb_translate_coordinates(o->x11, o->window, g->root, 0, 0), NULL) : NULL;
    if (t != NULL) { *x = t->dst_x; *y = t->dst_y; }
    bool known = t != NULL;
    free(t);
    free(g);
    return known;
}

uint32_t coven_window_place(int32_t *out, uint64_t len) {
    if (owns[at].x11 == NULL || len < 2) return 0;
    return x11_corner(&owns[at], &out[0], &out[1]) ? 1 : 2;
}

// Static gravity: the place is that of the window itself, whatever frame the desktop puts around it.
static void x11_move(const struct own *o, int32_t x, int32_t y) {
    x11_tell(o, "_NET_MOVERESIZE_WINDOW", (uint32_t[5]){ 10 | 1 << 8 | 1 << 9 | 2 << 12, (uint32_t)x, (uint32_t)y });
    // Without a window manager, and while the window is hidden, nobody else listens.
    xcb_configure_window(o->x11, o->window, XCB_CONFIG_WINDOW_X | XCB_CONFIG_WINDOW_Y, (int32_t[2]){ x, y });
    // Else the desktop chooses a place when it shows the window. 1 is USPosition.
    xcb_get_property_reply_t *r = xcb_get_property_reply(o->x11, xcb_get_property(o->x11, 0, o->window, XCB_ATOM_WM_NORMAL_HINTS, XCB_ATOM_WM_SIZE_HINTS, 0, 18), NULL);
    uint32_t hints[18] = { 0 };
    if (r != NULL && r->format == 32) memcpy(hints, xcb_get_property_value(r), (size_t)xcb_get_property_value_length(r) < sizeof hints ? (size_t)xcb_get_property_value_length(r) : sizeof hints);
    hints[0] |= 1 | 1 << 9;
    hints[1] = (uint32_t)x; hints[2] = (uint32_t)y;
    hints[17] = 10;
    xcb_change_property(o->x11, XCB_PROP_MODE_REPLACE, o->window, XCB_ATOM_WM_NORMAL_HINTS, XCB_ATOM_WM_SIZE_HINTS, 32, 18, hints);
    xcb_flush(o->x11);
    free(r);
}

uint32_t coven_window_put(int64_t x, int64_t y) {
    const struct own *o = &owns[at];
    if (o->x11 == NULL) return 0;
    // All screens together are the root window. A window manager keeps what is in between from being lost.
    xcb_get_geometry_reply_t *g = xcb_get_geometry_reply(o->x11, xcb_get_geometry(o->x11, o->window), NULL);
    xcb_get_geometry_reply_t *all = g != NULL ? xcb_get_geometry_reply(o->x11, xcb_get_geometry(o->x11, g->root), NULL) : NULL;
    bool fits = all != NULL && x + g->width > 60 && y >= 0 && x + 60 < all->width && y + 20 < all->height;
    free(all);
    free(g);
    if (fits) x11_move(o, (int32_t)x, (int32_t)y);
    return fits;
}

static xcb_query_pointer_reply_t *x11_pointer(const struct own *o) {
    xcb_get_geometry_reply_t *g = xcb_get_geometry_reply(o->x11, xcb_get_geometry(o->x11, o->window), NULL);
    xcb_query_pointer_reply_t *p = g != NULL ? xcb_query_pointer_reply(o->x11, xcb_query_pointer(o->x11, g->root), NULL) : NULL;
    free(g);
    return p;
}

void coven_window_to_pointer(void) {
    if (owns[at].x11 == NULL) return;
    xcb_query_pointer_reply_t *p = x11_pointer(&owns[at]);
    if (p != NULL) x11_move(&owns[at], p->root_x - 120, p->root_y - 14);
    free(p);
}

// Whether `w` is `top`, or in it: window managers put a window into a frame.
static bool x11_within(xcb_connection_t *c, xcb_window_t w, xcb_window_t top) {
    for (int deep = 0; deep < 8 && w != XCB_NONE; deep++) {
        if (w == top) return true;
        xcb_query_tree_reply_t *t = xcb_query_tree_reply(c, xcb_query_tree(c, w), NULL);
        xcb_window_t up = t != NULL ? t->parent : XCB_NONE;
        free(t);
        w = up;
    }
    return false;
}

int64_t coven_window_under(int32_t *out, uint64_t len) {
    if (owns[0].x11 == NULL || len < 2) return -1;
    // The child of the root window under the pointer is the one on top there.
    xcb_query_pointer_reply_t *p = x11_pointer(&owns[0]);
    int64_t found = -1;
    for (int64_t n = 0; p != NULL && found < 0 && n < WINDOWS; n++) {
        const struct own *o = &owns[n];
        int32_t x, y;
        if (!o->used || o->x11 == NULL || !x11_within(o->x11, o->window, p->child) || !x11_corner(o, &x, &y)) continue;
        xcb_get_geometry_reply_t *g = xcb_get_geometry_reply(o->x11, xcb_get_geometry(o->x11, o->window), NULL);
        if (g != NULL && g->width > 0 && g->height > 0) {
            out[0] = (p->root_x - x) * 10000 / g->width;
            out[1] = (p->root_y - y) * 10000 / g->height;
            found = n;
        }
        free(g);
    }
    free(p);
    return found;
}
