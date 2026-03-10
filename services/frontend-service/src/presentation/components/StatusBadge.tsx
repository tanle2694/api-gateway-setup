interface Props {
  status: string
}

export function StatusBadge({ status }: Props) {
  const cls = `badge badge-${status.toLowerCase().replace(/_/g, '_')}`
  const label = status.replace(/_/g, ' ')
  return <span className={cls}>{label}</span>
}
