import { toast } from "sonner"

const openMail = (email: string) => () => {
  window.location.href = `mailto:${email}`
}

/** Copy the address and say so; if the clipboard is blocked, show it selectable instead. */
export async function copyEmail(email: string) {
  try {
    await navigator.clipboard.writeText(email)
    toast.success(
      <span>
        copied <span className="text-vice-mint">{email}</span>
      </span>,
      { action: { label: "open mail", onClick: openMail(email) } },
    )
  } catch {
    toast(
      <span>
        email me at <span className="select-all text-vice-mint">{email}</span>
      </span>,
      { action: { label: "open mail", onClick: openMail(email) } },
    )
  }
}
