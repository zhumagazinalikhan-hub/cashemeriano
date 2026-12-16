'use client';

export default function ConfirmButton({ message, children }: { message: string; children: React.ReactNode }) {
  return (
    <button className="btn danger" style={{ width: '100%' }} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
