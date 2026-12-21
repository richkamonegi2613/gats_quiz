import { Card, Skeleton } from "antd";

export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Đang tải trang quản trị"
      className="grid gap-6 lg:gap-8"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="w-52">
          <Skeleton active title paragraph={false} />
        </div>
        <div className="w-32">
          <Skeleton active title={false} paragraph={{ rows: 1 }} />
        </div>
      </div>
      <Card>
        <Skeleton active paragraph={{ rows: 2 }} />
      </Card>
      <Card styles={{ body: { padding: 0 } }}>
        <div className="border-b border-slate-200 p-4">
          <Skeleton
            active
            title={false}
            paragraph={{ rows: 1, width: "45%" }}
          />
        </div>
        <div className="grid gap-5 p-4 sm:p-6">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton
              key={index}
              active
              title={false}
              paragraph={{ rows: 1 }}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
