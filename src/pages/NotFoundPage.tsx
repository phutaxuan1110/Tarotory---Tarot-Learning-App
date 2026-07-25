import { Link } from 'react-router-dom';
import { Header, Screen } from '@/components/layout';
import { Button, EmptyState } from '@/components/ui';

export default function NotFoundPage() {
  return (
    <>
      <Header title="Không tìm thấy trang" />
      <Screen>
        <EmptyState
          title="Đường dẫn này không tồn tại"
          description="Có thể liên kết đã cũ. Bạn có thể quay về trang chủ hoặc mở thư viện 78 lá."
          action={
            <div className="flex gap-2">
              <Link to="/">
                <Button size="sm">Về trang chủ</Button>
              </Link>
              <Link to="/library">
                <Button size="sm" variant="secondary">
                  Mở thư viện
                </Button>
              </Link>
            </div>
          }
        />
      </Screen>
    </>
  );
}
