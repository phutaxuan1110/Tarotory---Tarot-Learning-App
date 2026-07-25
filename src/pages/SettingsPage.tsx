import { useRef, useState } from 'react';
import { Download, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { Header, Screen } from '@/components/layout';
import { Button, Chip } from '@/components/ui';
import { ConfirmDialog, useToast } from '@/components/ui/Overlays';
import { downloadBackup, parseBackup } from '@/services/backup';
import { validateDeck } from '@/data/cards';
import { IMAGE_CREDIT, IMAGE_LICENSE } from '@/data/imageManifest';
import { SCHEMA_VERSION } from '@/services/storage';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils';

const DAILY_CHOICES = [3, 5, 8, 12];
const WEEKLY_CHOICES = [15, 25, 40, 60];

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="tap flex w-full items-center justify-between gap-3 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[0.9375rem] text-ivory">{label}</span>
        <span className="block text-2xs leading-snug text-muted">{description}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors',
          checked ? 'bg-gold' : 'bg-white/15',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-full bg-white transition-[left]',
            checked ? 'left-[1.375rem]' : 'left-0.5',
          )}
        />
      </span>
    </button>
  );
}

export default function SettingsPage() {
  const toast = useToast();
  const state = useAppStore();
  const updateSettings = useAppStore((s) => s.updateSettings);
  const replaceState = useAppStore((s) => s.replaceState);
  const resetProgress = useAppStore((s) => s.resetProgress);

  const fileInput = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseBackup> | null>(null);
  const [validation, setValidation] = useState<ReturnType<typeof validateDeck> | null>(null);

  async function handleFile(file: File) {
    const text = await file.text();
    const result = parseBackup(text);
    if (!result.ok) {
      toast.show(result.error, 'error');
      return;
    }
    setPendingImport(result);
    setImportOpen(true);
  }

  return (
    <>
      <Header title="Cài đặt" subtitle={`Dữ liệu lưu trên thiết bị · schema v${SCHEMA_VERSION}`} back />

      <Screen className="flex flex-col gap-4">
        {/* Mục tiêu */}
        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Mục tiêu mỗi ngày</p>
          <div className="flex flex-wrap gap-1.5">
            {DAILY_CHOICES.map((choice) => (
              <Chip
                key={choice}
                active={state.settings.dailyGoalCards === choice}
                onClick={() => updateSettings({ dailyGoalCards: choice })}
              >
                {choice} lá
              </Chip>
            ))}
          </div>

          <p className="label-eyebrow mb-2 mt-4">Mục tiêu mỗi tuần</p>
          <div className="flex flex-wrap gap-1.5">
            {WEEKLY_CHOICES.map((choice) => (
              <Chip
                key={choice}
                active={state.settings.weeklyGoalCards === choice}
                onClick={() => updateSettings({ weeklyGoalCards: choice })}
              >
                {choice} lá
              </Chip>
            ))}
          </div>
        </section>

        {/* Tùy chọn học */}
        <section className="panel flex flex-col gap-4 p-4">
          <p className="label-eyebrow">Cách học</p>
          <Toggle
            label="Ẩn tên lá trên flashcard"
            description="Mặt trước chỉ hiện hình, giúp luyện nhận diện bằng tranh."
            checked={state.settings.hideNamesInFlashcards}
            onChange={(next) => updateSettings({ hideNamesInFlashcards: next })}
          />
          <Toggle
            label="Giảm chuyển động"
            description="Tắt hiệu ứng lật và xoay thẻ. Hệ điều hành bật sẵn thì luôn được tôn trọng."
            checked={state.settings.reduceMotion}
            onChange={(next) => updateSettings({ reduceMotion: next })}
          />
        </section>

        {/* Sao lưu */}
        <section className="panel p-4">
          <p className="label-eyebrow">Sao lưu và khôi phục</p>
          <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted">
            Ghi chú, lá yêu thích và tiến độ được lưu trên chính thiết bị này. Hãy xuất bản sao
            trước khi xóa dữ liệu trình duyệt hoặc chuyển sang máy khác.
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="secondary"
              block
              onClick={() => {
                downloadBackup(state);
                toast.show('Đã tạo file sao lưu', 'success');
              }}
            >
              <Download aria-hidden="true" className="size-4" />
              Xuất JSON
            </Button>
            <Button variant="secondary" block onClick={() => fileInput.current?.click()}>
              <Upload aria-hidden="true" className="size-4" />
              Nhập JSON
            </Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void handleFile(file);
            }}
          />
        </section>

        {/* Kiểm tra dữ liệu */}
        <section className="panel p-4">
          <p className="label-eyebrow">Kiểm tra bộ dữ liệu</p>
          <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted">
            Đối chiếu ngay trên thiết bị: đủ 78 lá, đúng 22 Ẩn Chính, 14 lá mỗi bộ, không trùng ID
            hay slug, và mỗi lá có đúng một ảnh.
          </p>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => {
              const result = validateDeck();
              setValidation(result);
              toast.show(
                result.ok ? 'Bộ dữ liệu hợp lệ' : `Có ${result.errors.length} vấn đề`,
                result.ok ? 'success' : 'error',
              );
            }}
          >
            <ShieldCheck aria-hidden="true" className="size-4" />
            Chạy kiểm tra
          </Button>

          {validation ? (
            validation.ok ? (
              <p className="mt-3 rounded-lg border border-gold/30 bg-gold/[0.08] p-3 text-[0.875rem] text-gold-soft">
                Hợp lệ: 78 lá, 22 Ẩn Chính, 14 lá mỗi bộ, 78 ảnh khớp đúng, không có ID hay slug
                trùng.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1 rounded-lg border border-red-400/30 bg-red-500/[0.08] p-3">
                {validation.errors.map((error) => (
                  <li key={error} className="text-[0.8125rem] text-red-100">
                    {error}
                  </li>
                ))}
              </ul>
            )
          ) : null}
        </section>

        {/* Xóa tiến độ */}
        <section className="panel p-4">
          <p className="label-eyebrow">Xóa tiến độ</p>
          <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted">
            Xóa toàn bộ tiến độ, ghi chú, bộ sưu tập và thành tựu trên thiết bị này. Nội dung 78 lá
            bài không bị ảnh hưởng.
          </p>
          <Button variant="danger" className="mt-3" onClick={() => setResetOpen(true)}>
            <RotateCcw aria-hidden="true" className="size-4" />
            Xóa tiến độ học
          </Button>
        </section>

        {/* Nguồn */}
        <section className="panel p-4">
          <p className="label-eyebrow">Nguồn nội dung</p>
          <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted">
            Nội dung 78 lá đúc kết từ A. E. Waite, <em>The Pictorial Key to the Tarot</em> (1911),
            dựa trên bản <em>The Key to the Tarot</em> (1910).
          </p>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">
            Ảnh: {IMAGE_CREDIT}. {IMAGE_LICENSE}.
          </p>
          <p className="mt-2 text-2xs leading-relaxed text-faint">
            Tarot ở đây là công cụ tự suy ngẫm, không phải phương tiện dự đoán tương lai. Với các
            vấn đề sức khỏe, pháp lý hay tài chính, hãy tìm người có chuyên môn phù hợp.
          </p>
        </section>
      </Screen>

      <ConfirmDialog
        open={resetOpen}
        title="Xóa toàn bộ tiến độ"
        message="Tiến độ, ghi chú, nhật ký, bộ sưu tập, thành tựu và XP sẽ bị xóa khỏi thiết bị. Không thể hoàn tác, nên hãy xuất bản sao trước nếu cần."
        confirmLabel="Xóa tất cả"
        destructive
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetProgress();
          setResetOpen(false);
          toast.show('Đã xóa tiến độ học', 'success');
        }}
      />

      <ConfirmDialog
        open={importOpen}
        title="Ghi đè bằng bản sao lưu"
        message={
          pendingImport?.ok
            ? `File hợp lệ.${pendingImport.warning ? ` ${pendingImport.warning}` : ''} Toàn bộ dữ liệu hiện tại trên thiết bị sẽ bị thay thế.`
            : 'File không hợp lệ.'
        }
        confirmLabel="Ghi đè dữ liệu"
        destructive
        onCancel={() => {
          setImportOpen(false);
          setPendingImport(null);
        }}
        onConfirm={() => {
          if (pendingImport?.ok) {
            replaceState(pendingImport.state);
            toast.show('Đã khôi phục từ bản sao lưu', 'success');
          }
          setImportOpen(false);
          setPendingImport(null);
        }}
      />
    </>
  );
}
