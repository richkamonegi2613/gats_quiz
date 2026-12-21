import { Card } from "antd";
import type { ReactNode } from "react";
import styles from "./room-detail.module.css";

export function RoomPanel({
  title,
  secondary = false,
  icon,
  context,
  action,
  children,
}: {
  title: string;
  secondary?: boolean;
  icon: ReactNode;
  context?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  const Heading = secondary ? "h2" : "h1";
  return (
    <Card className={styles.panel} classNames={{ body: styles.panelBody }}>
      <div className={styles.heading}>
        <div className={styles.identity}>
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
          <div>
            <Heading>{title}</Heading>
            {context && <div className={styles.meta}>{context}</div>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
