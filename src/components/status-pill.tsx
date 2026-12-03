import type { HealthStatus } from '@/domain/types';
import { Badge, type BadgeVariant } from './ui/badge';

const map: Record<HealthStatus, { label: string; variant: BadgeVariant }> = {
  starting: { label: 'Starting', variant: 'info' },
  healthy: { label: 'Healthy', variant: 'success' },
  degraded: { label: 'Degraded', variant: 'warning' },
  critical: { label: 'Critical', variant: 'danger' },
};

export function StatusPill({ status }: { status: HealthStatus }) {
  const { label, variant } = map[status];
  return <Badge variant={variant}>{label}</Badge>;
}