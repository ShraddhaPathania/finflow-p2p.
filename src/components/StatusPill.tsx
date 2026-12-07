import React from 'react';
import { BudgetSignal, InvoiceStatus, POStatus } from '../p2p/types';

type Tone = 'green' | 'orange' | 'red' | 'blue' | 'slate';

const TONE_CLASSES: Record<Tone, string> = {
  green: 'bg-[#ebf5ee] text-[#107e3e] border-[#b7dfc5]',
  orange: 'bg-[#fef4e8] text-[#b45309] border-[#f6d5a8]',
  red: 'bg-[#fdecec] text-[#bb0000] border-[#f4bcbc]',
  blue: 'bg-[#eaf3fc] text-[#0854a0] border-[#b9d7f5]',
  slate: 'bg-[#eef1f4] text-[#475569] border-[#d5dce2]',
};

export const StatusPill: React.FC<{ label: string; tone: Tone }> = ({ label, tone }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]}`}
  >
    {label}
  </span>
);

export function getPOStatusTone(status: POStatus): Tone {
  switch (status) {
    case 'Paid':
    case 'Received':
    case 'Invoiced-Open':
      return 'green';
    case 'Ordered':
    case 'Partially Received':
      return 'blue';
    case 'Pending Approval':
      return 'orange';
    case 'Invoiced-Blocked':
    case 'Rejected':
      return 'red';
  }
}

export function getInvoiceStatusTone(status: InvoiceStatus): Tone {
  switch (status) {
    case 'Paid':
    case 'Open':
      return 'green';
    case 'Blocked':
      return 'red';
  }
}

export function getBudgetSignalTone(signal: BudgetSignal): Tone {
  switch (signal) {
    case 'On track':
      return 'green';
    case 'Watch':
      return 'orange';
    case 'Action':
      return 'red';
  }
}
