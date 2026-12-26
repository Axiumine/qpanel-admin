import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen } from '@/components/ui/icons'
import type { RowFilter } from '@/lists/useFilteredRows'
import { useFilteredRows } from '@/lists/useFilteredRows'
import { useSortedRows } from '@/lists/useSortedRows'

export interface GpuModel {
  readonly id: string
  readonly name: string
}

const column = columnHelper<GpuModel>()

/** The name is all a model has: it is what the table sorts and filters by. */
const SORT_FIELDS: Readonly<Partial<Record<string, 'name'>>> = { name: 'name' }
const ROW_FILTERS: Readonly<Record<string, RowFilter<GpuModel>>> = { name: { kind: 'text', of: (gpu) => gpu.name } }

interface GpuTableProps {
  /** Every model: the table sorts and filters them here. */
  gpus: readonly GpuModel[]
  onRename: (gpu: GpuModel) => void
  onDelete: (gpu: GpuModel) => void
}

/** The GPU models, a line each with its buttons, in the order the service gave them until a header is pressed. */
export const GpuTable = ({ gpus, onRename, onDelete }: GpuTableProps) => {
  const { filters, values, onFilter, filtered } = useFilteredRows(gpus, ROW_FILTERS)
  const { sort, setSort, sorted } = useSortedRows<GpuModel, 'name'>(filtered, (gpu, field) => gpu[field])

  const columns = column.columns([
    column.accessor('name', { header: 'Name', cell: (info) => <span className="break-words">{info.getValue()}</span> }),
    column.display({
      id: 'actions',
      header: 'Actions',
      cell: (info) => {
        const gpu = info.row.original

        return (
          <div className="flex justify-end gap-2">
            <IconButton
              label={`Rename GPU model ${gpu.name}`}
              tooltip="Rename GPU model"
              onClick={() => {
                onRename(gpu)
              }}
            >
              <IconPen />
            </IconButton>
            <DeleteButton
              action="Delete GPU model"
              label={`Delete GPU model ${gpu.name}`}
              title="Delete this GPU model?"
              description={`${gpu.name} will be deleted. This cannot be undone.`}
              onConfirm={() => {
                onDelete(gpu)
              }}
            />
          </div>
        )
      }
    })
  ])

  return (
    <DataTable
      label="GPU models"
      columns={columns}
      rows={sorted}
      sort={sort}
      sortFields={SORT_FIELDS}
      onSort={setSort}
      filters={filters}
      values={values}
      onFilter={onFilter}
    />
  )
}
