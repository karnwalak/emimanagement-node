export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-xl mb-3">
            E
          </div>
          <h1 className="text-2xl font-bold">EMI Manager</h1>
          <p className="text-sm text-muted-foreground">Your complete loan tracking solution</p>
        </div>
        {children}
      </div>
    </div>
  );
}
