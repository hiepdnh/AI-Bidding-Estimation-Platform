import { ComplexityTable } from '@/components/admin/complexity-table';
import { EffortDistributionTable } from '@/components/admin/effort-distribution-table';
import { OnsiteOffshoreTable } from '@/components/admin/onsite-offshore-table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getOrCreateGlobalParameters } from '@/lib/queries/parameters';

// DB tables don't exist yet at Docker build time (migrations run on container start) — never
// statically prerender this page.
export const dynamic = 'force-dynamic';

export default async function ParametersPage() {
  const parameters = await getOrCreateGlobalParameters();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Baseline Parameters</h1>
        <p className="text-sm text-muted-foreground">
          Tham số ước tính mặc định (global) áp dụng cho mọi bid mới — được đọc lại mới nhất mỗi khi AI draft hoặc PM chỉnh sửa
          estimation.
        </p>
      </div>
      <Tabs defaultValue="complexity">
        <TabsList>
          <TabsTrigger value="complexity">Complexity Levels</TabsTrigger>
          <TabsTrigger value="effort">Effort Distribution</TabsTrigger>
          <TabsTrigger value="onsite">Onsite/Offshore</TabsTrigger>
        </TabsList>
        <TabsContent value="complexity" className="mt-4">
          <ComplexityTable items={parameters.complexityLevels} />
        </TabsContent>
        <TabsContent value="effort" className="mt-4">
          <EffortDistributionTable items={parameters.effortDistributionItems} />
        </TabsContent>
        <TabsContent value="onsite" className="mt-4">
          <OnsiteOffshoreTable items={parameters.onsiteOffshoreItems} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
