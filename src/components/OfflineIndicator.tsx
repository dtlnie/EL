import {useEffect, useState} from 'react';
import {WifiOff} from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 left-3 z-40 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-warn-soft px-3 py-1.5 text-xs font-medium text-warn shadow-sm md:bottom-4 md:left-4"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Đang ngoại tuyến — vẫn học được các bài đã lưu</span>
    </div>
  );
}
