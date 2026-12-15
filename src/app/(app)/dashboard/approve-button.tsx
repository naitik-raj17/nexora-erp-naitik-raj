'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/form';
import { initialState } from '@/lib/action-state';
import { transitionPoAction } from '../purchase-orders/actions';

/** One-click approval from the dashboard; rejection needs a reason, so it stays on the PO page. */
export function ApproveButton({ id }: { id: string }) {
  const [state, run] = useActionState(transitionPoAction.bind(null, id), initialState);
  return (
    <form action={run} className="flex items-center gap-2">
      {state.error && (
        <span role="alert" className="text-sm text-destructive">
          {state.error}
        </span>
      )}
      <SubmitButton name="transition" value="approve" size="sm">
        Approve
      </SubmitButton>
    </form>
  );
}
