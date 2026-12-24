import type { HobbyLeg, Side, SkillTreeData, SquareNode } from "./types";

export const HUB_RADIUS = 68;
export const HUB_APOTHEM = HUB_RADIUS * Math.cos(Math.PI / 8); // ~62.82px to flat octagon face
export const SQUARE_SIZE = 48;
export const SQUARE_STEP = 88; // 48px ornate square + 40px twin-rail bridge
export const LEG_ROW_GAP = 108;
export const KNEE_BASE_X = 192;
export const KNEE_OUTER_BOOST = 0;
export const FIRST_SQUARE_OFFSET = 58;

// Bottom Personal wing (Gym & Reading descending vertically, tightly paired)
export const PERSONAL_COL_GAP = 104;
export const PERSONAL_KNEE_Y = 176;
export const PERSONAL_FIRST_SQUARE_OFFSET = 58;

export interface Point {
  x: number;
  y: number;
}

export interface PositionedSquare {
  square: SquareNode;
  leg: HobbyLeg;
  cx: number;
  cy: number;
  x: number;
  y: number;
  size: number;
  ghostOrder: number; // 0, 1, 2+ for faded backlog squares, -1 otherwise
}

export interface PositionedLeg {
  leg: HobbyLeg;
  side: Side;
  orientation: "horizontal" | "vertical";
  hubAnchor: Point;
  knee: Point;
  tip: Point;
  femurPath: string;
  spinePath: string;
  labelPoint: Point;
  labelAnchor: "start" | "end" | "middle";
  squares: PositionedSquare[];
}

export interface SpiderLayout {
  hubRadius: number;
  legs: PositionedLeg[];
  productiveHeader: Point;
  creativeHeader: Point;
  personalHeader: Point | null;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
  };
}

/**
 * Lays out Productive (upper-left ~45 deg wing) and Creative (upper-right ~45 deg wing).
 * Shifted upward slightly when the bottom Personal wing exists so all 3 sides balance symmetrically.
 */
function layoutHorizontalWing(
  legs: HobbyLeg[],
  side: "productive" | "creative",
  hasPersonalWing: boolean
): PositionedLeg[] {
  const dir = side === "productive" ? -1 : 1;
  const count = legs.length;
  if (count === 0) return [];

  const totalSpanY = (count - 1) * LEG_ROW_GAP;
  // Lift upper-left and upper-right wings cleanly above the hub to form 3 distinct clusters
  const wingCenterY = hasPersonalWing ? -272 : 0;
  const startY = wingCenterY - totalSpanY / 2;

  const invSqrt2 = Math.SQRT1_2;
  const trackSpacing = count > 4 ? Math.max(8, 36 / (count - 1)) : 12;
  const baseRiserX = 74;

  return legs.map((leg, idx) => {
    const t = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1; // -1 (top) .. +1 (bottom)
    const kneeY = startY + idx * LEG_ROW_GAP;
    const kneeX = dir * (KNEE_BASE_X + Math.abs(t) * KNEE_OUTER_BOOST);

    let hubAnchor: Point;
    let femurPath: string;

    if (hasPersonalWing) {
      // Exit strictly perpendicular to the 45-deg flat upper-left / upper-right octagon face
      const s = (idx - (count - 1) / 2) * trackSpacing;
      hubAnchor = {
        x: dir * (HUB_APOTHEM + s) * invSqrt2,
        y: (s - HUB_APOTHEM) * invSqrt2,
      };

      // Parallel 45-deg diagonal out -> 22.5-deg mitered turn -> parallel vertical risers -> 90-deg horizontal into row
      const riserX = dir * (baseRiserX + idx * trackSpacing);
      const dx = Math.abs(riserX - hubAnchor.x);
      const bend1Y = hubAnchor.y - dx;

      femurPath = [
        `M ${hubAnchor.x.toFixed(1)} ${hubAnchor.y.toFixed(1)}`,
        `L ${riserX.toFixed(1)} ${bend1Y.toFixed(1)}`,
        `L ${riserX.toFixed(1)} ${kneeY.toFixed(1)}`,
        `L ${kneeX.toFixed(1)} ${kneeY.toFixed(1)}`,
      ].join(" ");
    } else {
      const attachAngleRad = (t * 42 * Math.PI) / 180;
      hubAnchor = {
        x: dir * Math.cos(attachAngleRad) * HUB_RADIUS,
        y: Math.sin(attachAngleRad) * HUB_RADIUS,
      };
      const elbowX = hubAnchor.x + (kneeX - hubAnchor.x) * 0.56;
      femurPath = `M ${hubAnchor.x.toFixed(1)} ${hubAnchor.y.toFixed(1)} L ${elbowX.toFixed(1)} ${kneeY.toFixed(1)} L ${kneeX.toFixed(1)} ${kneeY.toFixed(1)}`;
    }

    const knee: Point = { x: kneeX, y: kneeY };

    let backlogCounter = 0;
    const positionedSquares: PositionedSquare[] = leg.squares.map((square, sqIdx) => {
      const cx = knee.x + dir * (FIRST_SQUARE_OFFSET + sqIdx * SQUARE_STEP);
      const cy = knee.y;
      const ghostOrder = square.kind === "backlog" ? backlogCounter++ : -1;

      return {
        square,
        leg,
        cx,
        cy,
        x: cx - SQUARE_SIZE / 2,
        y: cy - SQUARE_SIZE / 2,
        size: SQUARE_SIZE,
        ghostOrder,
      };
    });

    const lastSquare = positionedSquares[positionedSquares.length - 1];
    const tip: Point = lastSquare
      ? { x: lastSquare.cx, y: lastSquare.cy }
      : { x: knee.x + dir * 40, y: knee.y };

    const spinePath = `M ${knee.x.toFixed(1)} ${knee.y.toFixed(1)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`;

    const firstEdgeX = knee.x + dir * (FIRST_SQUARE_OFFSET - SQUARE_SIZE / 2);
    const labelPoint: Point = {
      x: firstEdgeX,
      y: knee.y - SQUARE_SIZE / 2 - 13,
    };

    return {
      leg,
      side,
      orientation: "horizontal",
      hubAnchor,
      knee,
      tip,
      femurPath,
      spinePath,
      labelPoint,
      labelAnchor: side === "productive" ? "end" : "start",
      squares: positionedSquares,
    };
  });
}

/**
 * Lays out the bottom Personal wing (Gym & Reading) descending downward below the hub.
 */
function layoutPersonalWing(legs: HobbyLeg[]): PositionedLeg[] {
  const count = legs.length;
  if (count === 0) return [];

  const totalSpanX = (count - 1) * PERSONAL_COL_GAP;
  const startX = -totalSpanX / 2;

  return legs.map((leg, idx) => {
    const t = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1; // -1 (left: Gym) .. +1 (right: Reading)
    const kneeX = startX + idx * PERSONAL_COL_GAP;
    const kneeY = PERSONAL_KNEE_Y;

    // Exit straight down from the bottom flat face of the octagon, then step outward at 45 deg
    const anchorSpacing = count > 1 ? Math.min(24, 34 / (count - 1)) : 0;
    const anchorX = (idx - (count - 1) / 2) * anchorSpacing;
    const hubAnchor: Point = {
      x: anchorX,
      y: HUB_APOTHEM,
    };

    const knee: Point = { x: kneeX, y: kneeY };
    const bend1Y = HUB_APOTHEM + 30;
    const bend2Y = bend1Y + Math.abs(kneeX - anchorX);
    const femurPath = [
      `M ${hubAnchor.x.toFixed(1)} ${hubAnchor.y.toFixed(1)}`,
      `L ${anchorX.toFixed(1)} ${bend1Y.toFixed(1)}`,
      `L ${kneeX.toFixed(1)} ${bend2Y.toFixed(1)}`,
      `L ${kneeX.toFixed(1)} ${kneeY.toFixed(1)}`,
    ].join(" ");

    let backlogCounter = 0;
    const positionedSquares: PositionedSquare[] = leg.squares.map((square, sqIdx) => {
      const cx = knee.x;
      const cy = knee.y + PERSONAL_FIRST_SQUARE_OFFSET + sqIdx * SQUARE_STEP;
      const ghostOrder = square.kind === "backlog" ? backlogCounter++ : -1;

      return {
        square,
        leg,
        cx,
        cy,
        x: cx - SQUARE_SIZE / 2,
        y: cy - SQUARE_SIZE / 2,
        size: SQUARE_SIZE,
        ghostOrder,
      };
    });

    const lastSquare = positionedSquares[positionedSquares.length - 1];
    const tip: Point = lastSquare
      ? { x: lastSquare.cx, y: lastSquare.cy }
      : { x: knee.x, y: knee.y + 42 };

    const spinePath = `M ${knee.x.toFixed(1)} ${knee.y.toFixed(1)} L ${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`;

    // Place label cleanly outward beside the knee joint so it never collides with squares
    const labelAnchor: "start" | "end" | "middle" =
      t < 0 ? "end" : t > 0 ? "start" : "middle";
    const labelPoint: Point =
      t < 0
        ? { x: knee.x - 18, y: knee.y + 4 }
        : t > 0
          ? { x: knee.x + 18, y: knee.y + 4 }
          : { x: knee.x, y: knee.y - 16 };

    return {
      leg,
      side: "personal",
      orientation: "vertical",
      hubAnchor,
      knee,
      tip,
      femurPath,
      spinePath,
      labelPoint,
      labelAnchor,
      squares: positionedSquares,
    };
  });
}

export function computeSpiderLayout(data: SkillTreeData): SpiderLayout {
  const hasPersonal = data.personalLegs.length > 0;
  const leftLegs = layoutHorizontalWing(data.productiveLegs, "productive", hasPersonal);
  const rightLegs = layoutHorizontalWing(data.creativeLegs, "creative", hasPersonal);
  const bottomLegs = layoutPersonalWing(data.personalLegs);
  const legs = [...leftLegs, ...rightLegs, ...bottomLegs];

  let minX = -HUB_RADIUS - 130;
  let maxX = HUB_RADIUS + 130;
  let minY = -HUB_RADIUS - 110;
  let maxY = HUB_RADIUS + 110;

  for (const leg of legs) {
    if (leg.orientation === "horizontal") {
      minY = Math.min(minY, leg.knee.y - SQUARE_SIZE / 2 - 48);
      maxY = Math.max(maxY, leg.knee.y + SQUARE_SIZE / 2 + 32);
      minX = Math.min(minX, leg.tip.x - 40);
      maxX = Math.max(maxX, leg.tip.x + 40);
    } else {
      minX = Math.min(minX, leg.knee.x - 110);
      maxX = Math.max(maxX, leg.knee.x + 110);
      maxY = Math.max(maxY, leg.tip.y + SQUARE_SIZE / 2 + 36);
    }
    for (const sq of leg.squares) {
      minX = Math.min(minX, sq.x - 28);
      maxX = Math.max(maxX, sq.x + sq.size + 28);
      minY = Math.min(minY, sq.y - 28);
      maxY = Math.max(maxY, sq.y + sq.size + 32);
    }
  }

  const headerY = minY - 34;
  minY = headerY - 30;

  const leftHeaderX =
    leftLegs[0]?.labelPoint.x ?? -(KNEE_BASE_X + FIRST_SQUARE_OFFSET);
  const rightHeaderX =
    rightLegs[0]?.labelPoint.x ?? KNEE_BASE_X + FIRST_SQUARE_OFFSET;

  const leftmostPersonal = bottomLegs[0];
  const personalHeader: Point | null = hasPersonal && leftmostPersonal
    ? { x: leftmostPersonal.knee.x - 18, y: PERSONAL_KNEE_Y - 30 }
    : null;

  return {
    hubRadius: HUB_RADIUS,
    legs,
    productiveHeader: { x: leftHeaderX, y: headerY },
    creativeHeader: { x: rightHeaderX, y: headerY },
    personalHeader,
    bounds: {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
    },
  };
}
