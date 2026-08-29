import { createBid } from '@/actions/bid';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function NewBidPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Tạo Bid mới</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createBid} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Tên bid *</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="documentCode">Document Code</Label>
              <Input id="documentCode" name="documentCode" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="version">Version</Label>
              <Input id="version" name="version" defaultValue="1.0" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="effectiveDate">Effective Date</Label>
              <Input id="effectiveDate" name="effectiveDate" type="date" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pic">PIC</Label>
              <Input id="pic" name="pic" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reviewer">Reviewer</Label>
              <Input id="reviewer" name="reviewer" />
            </div>
            <Button type="submit" className="w-full">
              Tạo Bid
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
