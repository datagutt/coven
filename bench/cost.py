"""cost.py SECONDS PID...: what processes use over a while, on macOS."""
import ctypes, sys, time
F = "user system pkg_idle_wkups interrupt_wkups pageins wired resident footprint start_abs exit_abs c_user c_system c_pkg c_int c_pageins c_elapsed read written cpu_default cpu_maint cpu_bg cpu_util cpu_legacy cpu_inter cpu_uinit billed_sys serviced_sys logical_writes life_max_foot instr cycles billed_energy serviced_energy interval_max_foot runnable flags user_p sys_p pinstr pcycles energy_nj penergy_nj".split()
lib = ctypes.CDLL(None); tb = (ctypes.c_uint32 * 2)(); lib.mach_timebase_info(tb)
def usage(pid):
    b = (ctypes.c_uint64 * 80)()
    if lib.proc_pid_rusage(pid, 6, b): raise SystemExit(f"no process {pid}")
    return dict(zip(F, b[2:]))
def report(secs, pids):
    a = [usage(p) for p in pids]; t = time.time(); time.sleep(secs); dt = time.time() - t
    out = []
    for p, x in zip(pids, a):
        y = usage(p); d = {k: y[k] - x[k] for k in F}; ns = tb[0] / tb[1]
        out.append(dict(cpu_pct=(d["user"] + d["system"]) * ns / dt / 1e7, sys_pct=d["system"] * ns / dt / 1e7, idle_wk=d["pkg_idle_wkups"] / dt, int_wk=d["interrupt_wkups"] / dt,
            mw=d["energy_nj"] / dt / 1e6, minstr=d["instr"] / dt / 1e6, foot_mb=y["footprint"] / 1e6, max_foot_mb=y["life_max_foot"] / 1e6, rss_mb=y["resident"] / 1e6, wr_kbs=d["written"] / dt / 1e3))
    return out
if __name__ == "__main__":
    for p, r in zip(sys.argv[2:], report(float(sys.argv[1]), [int(p) for p in sys.argv[2:]])): print(p, " ".join(f"{k}={v:.2f}" for k, v in r.items()))
