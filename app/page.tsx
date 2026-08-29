import { selectRole } from '@/actions/role';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/30 p-8">
      <div className="text-center">
        <h1 className="text-2xl font-semibold">AI Bidding &amp; Estimation Platform</h1>
        <p className="mt-1 text-muted-foreground">Chọn vai trò để tiếp tục — prototype nội bộ, không cần đăng nhập.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Admin</CardTitle>
            <CardDescription>Quản lý baseline parameters: complexity, effort distribution, onsite/offshore.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={selectRole}>
              <input type="hidden" name="role" value="admin" />
              <Button type="submit" variant="outline" size="lg" className="w-full">
                Vào với vai trò Admin
              </Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>PM</CardTitle>
            <CardDescription>Tạo bid, upload tài liệu, AI draft estimation, chỉnh sửa và approve.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={selectRole}>
              <input type="hidden" name="role" value="pm" />
              <Button type="submit" size="lg" className="w-full">
                Vào với vai trò PM
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
