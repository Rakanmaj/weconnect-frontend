import { cn } from "@/lib/utils";
import { skillTagClass } from "@/lib/skill-tag-styles";

export function SkillTag({ name, demonstrated = false, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        demonstrated
          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
          : skillTagClass(name),
        className,
      )}
    >
      {name}
    </span>
  );
}