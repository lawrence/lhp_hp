let timer: number | undefined

/**
 * Scrolls the experience window to one role and lights its row for a moment, for `git log`. The
 * window may still be on its way up, so this waits until the row is laid out. `smooth` is for when
 * the window was already open and the list visibly travels; a window that just opened starts there.
 */
export function showRole(id: string, body: HTMLElement | null, smooth: boolean) {
  window.clearTimeout(timer)
  let tries = 0
  const seek = () => {
    const row = document.getElementById(`role-${id}`)
    // No offsetParent means the window is still display: none.
    if (!row || !body || !row.offsetParent) {
      if (tries++ < 40) timer = window.setTimeout(seek, 50)
      return
    }
    // Offsets, not the on-screen box: the genie may still be scaling the window.
    let top = 0
    for (let el: HTMLElement | null = row; el && el !== body; el = el.offsetParent as HTMLElement | null) top += el.offsetTop
    body.scrollTo({ top: Math.max(0, top - 22), behavior: smooth ? "smooth" : "auto" })
    // Restart the flash if the same role is asked for twice.
    row.removeAttribute("data-flash")
    void row.offsetWidth
    row.setAttribute("data-flash", "")
    timer = window.setTimeout(() => row.removeAttribute("data-flash"), 1600)
  }
  seek()
}
