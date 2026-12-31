import { LoadingRows, Skeleton } from '@/components/states';

export default function Loading() {
  return (
    <div className="wrap pt-12">
      <Skeleton className="mb-8 h-10 w-64" />
      <LoadingRows rows={5} />
    </div>
  );
}
