import { Toaster as Sonner, type ToasterProps } from 'sonner';

export function Toaster({ theme = 'light', ...props }: ToasterProps) {
  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'group toast !rounded-xl !border !border-border !bg-card !text-foreground !shadow-lg !text-[13px] !font-medium',
          description: '!text-xs !text-muted-foreground',
          actionButton:
            '!bg-primary !text-primary-foreground !rounded-md !text-xs !font-medium',
          cancelButton: '!bg-muted !text-muted-foreground !rounded-md !text-xs',
        },
      }}
      {...props}
    />
  );
}
