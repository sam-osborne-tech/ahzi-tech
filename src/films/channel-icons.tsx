import type { ReactNode } from 'react'
import {
  EnvelopeIcon,
  FormIcon,
  InboxIcon,
  PageIcon,
  PersonIcon,
  PhoneIcon,
  ReceiptIcon,
  ReturnIcon,
  WrenchIcon,
} from './icons'
import type { Channel, RunId } from './runs'

export const channelIcons: Record<Channel, ReactNode> = {
  Billing: <ReceiptIcon />,
  Email: <EnvelopeIcon />,
  'Phone Call': <PhoneIcon />,
  'Shared Inbox': <InboxIcon />,
  'Web Form': <FormIcon />,
}

export const tabIcons: Record<RunId, ReactNode> = {
  contract: <PageIcon />,
  invoice: <ReceiptIcon />,
  lead: <PersonIcon />,
  refund: <ReturnIcon />,
  repair: <WrenchIcon />,
}
