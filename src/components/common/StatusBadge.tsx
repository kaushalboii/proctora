import React from 'react';
import { Badge } from '@/components/ui/badge';

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const normalized = status.toLowerCase();
  if (['published', 'active', 'pass', 'passed', 'evaluated', 'completed'].includes(normalized)) {
    return (
      <Badge variant="success" className="capitalize">
        {status.replace('_', ' ')}
      </Badge>
    );
  }
  if (['draft', 'pending', 'in_progress', 'upcoming', 'scheduled'].includes(normalized)) {
    return (
      <Badge variant="primary" className="capitalize">
        {status.replace('_', ' ')}
      </Badge>
    );
  }
  if (['inactive', 'archived', 'auto_submitted'].includes(normalized)) {
    return (
      <Badge variant="warning" className="capitalize">
        {status.replace('_', ' ')}
      </Badge>
    );
  }
  if (['fail', 'failed', 'suspended', 'expired'].includes(normalized)) {
    return (
      <Badge variant="error" className="capitalize">
        {status.replace('_', ' ')}
      </Badge>
    );
  }
  return (
    <Badge variant="default" className="capitalize">
      {status.replace('_', ' ')}
    </Badge>
  );
};
