import { BareArcLoader } from '@/components/ui/BareArcLoader';

export default function Loading() {
  return (
    <div className="flex min-h-[78svh] w-full items-center justify-center px-5 pt-24">
      <BareArcLoader size={42} label="Đang mở trang..." />
    </div>
  );
}
