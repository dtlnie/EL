import {useState} from 'react';
import {Download, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft whitespace-nowrap shrink-0 md:min-h-[36px]"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Cài app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft whitespace-nowrap shrink-0 md:min-h-[36px]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Cài app</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Hướng dẫn cài đặt trên iPhone và iPad"
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-4 sm:items-center"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-lg animate-fade-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-ink">
                  Cài Luyện câu lên màn hình chính
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Đóng"
                  className="rounded-lg p-1 text-ink-subtle hover:bg-surface-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-muted">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-accent mt-0.5">1.</span>
                  <span>
                    Mở trang này bằng <strong>Safari</strong>, rồi nhấn nút{' '}
                    <strong className="inline-flex items-center gap-1 text-ink">
                      <Share className="inline h-3.5 w-3.5" /> Chia sẻ
                    </strong>{' '}
                    ở thanh công cụ.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-accent mt-0.5">2.</span>
                  <span>
                    Kéo xuống chọn <strong className="text-ink">Thêm vào MH chính</strong> (Add to Home Screen).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-xs font-semibold text-accent mt-0.5">3.</span>
                  <span>
                    Nhấn <strong className="text-ink">Thêm</strong> ở góc trên bên phải để mở toàn màn hình như app riêng.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[42px] w-full rounded-lg bg-ink text-sm font-semibold text-white hover:bg-slate-800"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
