import styles from "@/components/shared/arrival.module.css"
import { cn } from "cn"

/** The place of a picture or a block still to come. It has the colour, the 0.2 s wait and the passing light of a `Slot`. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("rounded-md", styles.block, className)} {...props} />
}

export { Skeleton }
