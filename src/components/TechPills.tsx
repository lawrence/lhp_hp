import { Badge } from "@/components/ui/badge"

/** Technologies used, as Vice-string pills. */
export function TechPills({ tags }: { tags?: string[] }) {
  if (!tags?.length) return null
  return (
    <ul aria-label="Technologies used" className="mt-2.5 flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <li key={t}>
          <Badge variant="tag">{t}</Badge>
        </li>
      ))}
    </ul>
  )
}
