import { tr, useTranslation } from '@/i18n/useTranslation';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { locale } = useTranslation();
  const resolvedConfirmLabel =
    confirmLabel ?? tr(locale, 'Təsdiqlə', 'Confirm', 'Подтвердить');
  const resolvedCancelLabel =
    cancelLabel ?? tr(locale, 'Ləğv et', 'Cancel', 'Отмена');

  return (
    <Modal
      open={open}
      title={title}
      description={description}
      size="sm"
      onClose={() => {
        if (!loading) onClose();
      }}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {resolvedCancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm} disabled={loading}>
            {resolvedConfirmLabel}
          </Button>
        </>
      }
    >
      <></>
    </Modal>
  );
}
