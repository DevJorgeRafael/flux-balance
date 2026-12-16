import React from 'react';
import { ScreenHeader } from '@/components/ui/organisms/ScreenHeader';

interface ReminderScreenHeaderProps {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
}

export function ReminderScreenHeader({
  title,
  onBack,
  right,
}: ReminderScreenHeaderProps) {
  return <ScreenHeader title={title} onBack={onBack} right={right} />;
}
