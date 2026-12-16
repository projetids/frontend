import * as React from "react"
import { EyeIcon } from "lucide-react"
import { AtomButton } from "@/components/atoms"
import { cn } from "cn"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type TableSection = "header" | "body" | "footer" | null
type TableContextValue = {
  showRowDetails: boolean
  section: TableSection
}

const TableContext = React.createContext<TableContextValue>({
  showRowDetails: false,
  section: null,
})

function Table({
  className,
  children,
  showRowDetails = true,
  ...props
}: React.ComponentProps<"table"> & { showRowDetails?: boolean }) {
  return (
    <TableContext.Provider value={{ showRowDetails, section: null }}>
      <div
        data-slot="table-container"
        className="relative w-full overflow-x-auto"
      >
        <table
          data-slot="table"
          className={cn(
            "w-full min-w-160 table-fixed caption-bottom text-sm",
            className
          )}
          {...props}
        >
          {children}
        </table>
      </div>
    </TableContext.Provider>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  const context = React.useContext(TableContext)
  return (
    <TableContext.Provider value={{ ...context, section: "header" }}>
      <thead
        data-slot="table-header"
        className={cn("[&_tr]:border-b", className)}
        {...props}
      />
    </TableContext.Provider>
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  const context = React.useContext(TableContext)
  return (
    <TableContext.Provider value={{ ...context, section: "body" }}>
      <tbody
        data-slot="table-body"
        className={cn("[&_tr:last-child]:border-0", className)}
        {...props}
      />
    </TableContext.Provider>
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  const context = React.useContext(TableContext)
  return (
    <TableContext.Provider value={{ ...context, section: "footer" }}>
      <tfoot
        data-slot="table-footer"
        className={cn(
          "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
          className
        )}
        {...props}
      />
    </TableContext.Provider>
  )
}

type TableRowDetail = { label: string; value: string }

function TableRow({
  className,
  children,
  ...props
}: React.ComponentProps<"tr">) {
  const context = React.useContext(TableContext)
  const rowRef = React.useRef<HTMLTableRowElement>(null)
  const [detailsOpen, setDetailsOpen] = React.useState(false)
  const [details, setDetails] = React.useState<TableRowDetail[]>([])

  const cells = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<{ colSpan?: number }> =>
      React.isValidElement(child) && child.type === TableCell
  )
  const spanningCell = cells.find((cell) => cell.props.colSpan)
  const isHeaderRow =
    context.showRowDetails && context.section === "header"
  const isBodyRow =
    context.showRowDetails && context.section === "body" && cells.length > 0
  const isPlaceholderRow = isBodyRow && cells.length === 1 && spanningCell
  const isFooterSpan =
    context.showRowDetails && context.section === "footer" && spanningCell

  const rowChildren = (isPlaceholderRow || isFooterSpan) && spanningCell
    ? React.Children.map(children, (child) => {
        if (!React.isValidElement<{ colSpan?: number }>(child)) return child
        if (child.type !== TableCell || !child.props.colSpan) return child
        return React.cloneElement(child, {
          colSpan: child.props.colSpan + 1,
        })
      })
    : children

  function openDetails() {
    const row = rowRef.current
    const table = row?.closest("table")
    if (!row || !table) return

    const headers = Array.from(
      table.querySelector("thead tr")?.querySelectorAll("th") ?? []
    )
    const rowCells = Array.from(
      row.querySelectorAll<HTMLTableCellElement>(":scope > td")
    )
    const nextDetails = rowCells.flatMap((cell, index) => {
      if (cell.hasAttribute("data-table-row-details")) return []

      const label = headers[index]?.innerText.replace(/\s+/g, " ").trim()
      if (!label || /^actions?$/i.test(label)) return []

      const value = (cell.innerText || cell.textContent || "")
        .replace(/\u00a0/g, " ")
        .replace(/[ \t]+\n/g, "\n")
        .trim()
      return value ? [{ label, value }] : []
    })

    setDetails(nextDetails)
    setDetailsOpen(true)
  }

  return (
    <tr
      ref={rowRef}
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    >
      {rowChildren}
      {isHeaderRow ? (
        <TableHead className="w-20 min-w-20 text-right">Détail</TableHead>
      ) : null}
      {isBodyRow && !isPlaceholderRow ? (
        <TableCell
          data-table-row-details
          className="w-20 min-w-20 max-w-20 overflow-visible text-right"
        >
          <AtomButton
            size="icon-sm"
            variant="outline"
            className="text-foreground"
            aria-label="Voir le détail de cette ligne"
            title="Voir le détail"
            onClick={openDetails}
          >
            <EyeIcon className="size-4" aria-hidden="true" />
            <span className="sr-only">Voir le détail</span>
          </AtomButton>
          <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Détail de la ligne</DialogTitle>
                <DialogDescription>
                  Contenu complet des colonnes de cette ligne.
                </DialogDescription>
              </DialogHeader>
              <DialogBody>
                {details.length > 0 ? (
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {details.map((detail, index) => (
                      <div
                        key={`${detail.label}-${index}`}
                        className="min-w-0 rounded-lg border p-3"
                      >
                        <dt className="text-xs font-medium text-muted-foreground">
                          {detail.label}
                        </dt>
                        <dd className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap wrap-break-words text-sm">
                          {detail.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Aucun détail supplémentaire n’est disponible.
                  </p>
                )}
              </DialogBody>
            </DialogContent>
          </Dialog>
        </TableCell>
      ) : null}
    </tr>
  )
}

function TableHead({
  className,
  children,
  ...props
}: React.ComponentProps<"th">) {
  const label = typeof children === "string" ? children.trim() : ""
  const plainText =
    typeof children === "string" || typeof children === "number"
  const fullText = plainText ? String(children) : undefined
  const actionWidth =
    label === "Actions" || label === "Action" || label === "Document"
      ? "w-40 min-w-40"
      : undefined
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 max-w-56 overflow-hidden text-ellipsis px-2 text-left align-middle font-medium whitespace-nowrap text-foreground has-[[role=checkbox]]:pr-0",
        actionWidth,
        className
      )}
      {...props}
    >
      {plainText ? (
        <span className="block max-w-56 truncate" title={fullText}>
          {children}
        </span>
      ) : (
        children
      )}
    </th>
  )
}

function TableCell({
  className,
  children,
  ...props
}: React.ComponentProps<"td">) {
  const plainText =
    typeof children === "string" || typeof children === "number"
  const fullText = plainText ? String(children) : undefined
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "max-w-56 overflow-hidden text-ellipsis px-2 py-0 align-middle whitespace-nowrap has-[button]:max-w-none has-[button]:overflow-visible has-[[role=checkbox]]:pr-0",
        className
      )}
      {...props}
    >
      {plainText ? (
        <span className="block max-w-56 truncate" title={fullText}>
          {children}
        </span>
      ) : (
        children
      )}
    </td>
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
