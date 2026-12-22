import { memo } from "react";

import type { CSSProperties } from "react";

import type { Alert } from "../../domain/types";

import { countRow } from "../../performance";

function Row({
  alert,
  selected,
  onSelect,
  style,
}: {
  alert: Alert;
  selected: boolean;
  onSelect: (id: string) => void;
  style?: CSSProperties;
}) {
  countRow();
  return (
    <div
      role="row"
      data-row={alert.id}
      className={"log-row" + (selected ? " chosen" : "")}
      style={style}
    >
      <div role="cell">
        <button className="table-link" onClick={() => onSelect(alert.id)}>
          {alert.id}
        </button>
      </div>
      <div role="cell" className="mono">
        {alert.source}
      </div>
      <div role="cell" className="mono">
        {alert.destination}:{alert.port}
      </div>
      <div role="cell">{alert.category}</div>
      <div role="cell">{alert.score.toFixed(3)}</div>
      <div role="cell">
        <span className={"badge " + alert.severity.toLowerCase()}>
          {alert.severity}
        </span>
      </div>
      <div role="cell">{alert.status}</div>
    </div>
  );
}

export const LogRow = memo(Row);
