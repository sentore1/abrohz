export type Message = {
  success?: string;
  error?: string;
  message?: string;
};

export function FormMessage({ message }: { message: Message }) {
  if (!message || Object.keys(message).length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 w-full max-w-md text-sm">
      {message.success && (
        <div className="text-green-500 border-l-2 border-green-500 px-4">
          {message.success}
        </div>
      )}
      {message.error && (
        <div className="text-red-500 border-l-2 border-red-500 px-4">
          {message.error}
        </div>
      )}
      {message.message && (
        <div className="text-foreground border-l-2 px-4">{message.message}</div>
      )}
    </div>
  );
}
