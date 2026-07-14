import React, { useMemo } from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface ContactReasonData {
  id: string;
  name: string;
  csatImpact: number; // 0-100 scale (for chart positioning)
  volumeChange: number; // 0-100 scale (for chart positioning)
  isPositive: boolean; // true = green, false = red
  actualCsat: number; // Actual CSAT percentage
  actualResolution: number; // Actual Resolution percentage
}

export const csatData: ContactReasonData[] = [
  { id: '1', name: 'Blackouts', csatImpact: 85, volumeChange: 75, isPositive: false, actualCsat: 45, actualResolution: 40 },
  { id: '2', name: 'Login Error', csatImpact: 60, volumeChange: 90, isPositive: false, actualCsat: 52, actualResolution: 48 },
  { id: '3', name: 'Streaming Issues', csatImpact: 55, volumeChange: 45, isPositive: false, actualCsat: 48, actualResolution: 45 },
  { id: '4', name: 'Device Support', csatImpact: 70, volumeChange: 55, isPositive: false, actualCsat: 50, actualResolution: 47 },
  { id: '5', name: 'Ticketing', csatImpact: 45, volumeChange: 80, isPositive: false, actualCsat: 46, actualResolution: 43 },
  { id: '6', name: 'App Crash', csatImpact: 15, volumeChange: 70, isPositive: false, actualCsat: 42, actualResolution: 39 },
  { id: '7', name: 'Subscription', csatImpact: 25, volumeChange: 25, isPositive: true, actualCsat: 78, actualResolution: 75 },
  { id: '8', name: 'Password Reset', csatImpact: 75, volumeChange: 20, isPositive: true, actualCsat: 82, actualResolution: 79 },
  { id: '9', name: 'MLB.TV', csatImpact: 20, volumeChange: 15, isPositive: true, actualCsat: 85, actualResolution: 82 },
  { id: '10', name: 'Ball Park App', csatImpact: 30, volumeChange: 35, isPositive: true, actualCsat: 80, actualResolution: 77 },
];

export const resolutionData: ContactReasonData[] = [
  { id: '1', name: 'Blackouts', csatImpact: 83, volumeChange: 75, isPositive: false, actualCsat: 45, actualResolution: 40 },
  { id: '2', name: 'Login Error', csatImpact: 62, volumeChange: 90, isPositive: false, actualCsat: 52, actualResolution: 48 },
  { id: '3', name: 'Streaming Issues', csatImpact: 53, volumeChange: 45, isPositive: false, actualCsat: 48, actualResolution: 45 },
  { id: '4', name: 'Device Support', csatImpact: 68, volumeChange: 55, isPositive: false, actualCsat: 50, actualResolution: 47 },
  { id: '5', name: 'Ticketing', csatImpact: 47, volumeChange: 80, isPositive: false, actualCsat: 46, actualResolution: 43 },
  { id: '6', name: 'App Crash', csatImpact: 17, volumeChange: 70, isPositive: false, actualCsat: 42, actualResolution: 39 },
  { id: '7', name: 'Subscription', csatImpact: 27, volumeChange: 25, isPositive: true, actualCsat: 78, actualResolution: 75 },
  { id: '8', name: 'Password Reset', csatImpact: 73, volumeChange: 20, isPositive: true, actualCsat: 82, actualResolution: 79 },
  { id: '9', name: 'MLB.TV', csatImpact: 22, volumeChange: 15, isPositive: true, actualCsat: 85, actualResolution: 82 },
  { id: '10', name: 'Ball Park App', csatImpact: 32, volumeChange: 35, isPositive: true, actualCsat: 80, actualResolution: 77 },
];

const CustomTooltip = ({ active, payload, metricType }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;

    // Calculate negative impact based on the chart positioning
    // csatImpact represents position on X-axis (higher = more impact) - heavily weighted
    // volumeChange represents position on Y-axis (volume) - lightly weighted
    const scoreValue = metricType === 'csat' ? data.actualCsat : data.actualResolution;
    const impactPercent = (data.csatImpact / 100 * 5 + data.volumeChange / 100 * 0.5).toFixed(1);

    return (
      <div className="bg-white p-3 rounded-md shadow-lg border border-slate-200">
        <p className="font-semibold text-sm text-[#4A4A4A] mb-2">{data.name}</p>
        <p className="text-xs text-slate-600 mb-1">Volume Change: +{Math.round(data.volumeChange)}%</p>
        <p className="text-xs text-slate-600 mb-1">
          {metricType === 'csat' ? 'CSAT' : 'Resolution'} Score: {scoreValue}%
        </p>
        {!data.isPositive && (
          <p className="text-xs text-[#D8282B] font-semibold mb-2">
            Negative Impact: -{impactPercent}%
          </p>
        )}
        {data.isPositive && (
          <p className="text-xs text-emerald-600 font-semibold mb-2">
            Positive Impact: +{impactPercent}%
          </p>
        )}
        <p className="text-xs text-[#0076CE] font-semibold border-t border-slate-200 pt-2">
          Click to expand
        </p>
      </div>
    );
  }
  return null;
};

const CustomizedDot = (props: any) => {
  if (!props.cx || !props.cy || !props.payload) return null;

  const { cx, cy, payload, onClick, isSelected, selectedContactReason } = props;
  const color = payload.isPositive ? '#10b981' : '#D8282B';

  // Grey out if a contact reason is selected and this isn't it
  const isGreyedOut = selectedContactReason && payload.name !== selectedContactReason;
  const opacity = isGreyedOut ? 0.2 : 1;
  const textColor = isGreyedOut ? '#9CA3AF' : '#4A4A4A';

  // Calculate importance score (high volume AND high impact = more important)
  const importanceScore = (payload.csatImpact / 100) * (payload.volumeChange / 100);
  const isHighImportance = importanceScore > 0.35 || payload.name === 'Device Support' || payload.name === 'Ticketing'; // Top tier importance
  const radius = isHighImportance ? 8 : 6;

  return (
    <g
      onClick={() => onClick && onClick(payload)}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      {/* Pulsing ring for high importance items */}
      {isHighImportance && !isGreyedOut && (
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={2}
          opacity={0.6}
        >
          <animate
            attributeName="r"
            from={radius}
            to={radius + 6}
            dur="1.5s"
            begin="0s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            from="0.6"
            to="0"
            dur="1.5s"
            begin="0s"
            repeatCount="indefinite"
          />
        </circle>
      )}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={color}
        stroke="white"
        strokeWidth={2}
        opacity={opacity}
      />
      <text
        x={cx + 12}
        y={cy + 4}
        fill={textColor}
        fontSize="13"
        fontWeight="600"
        fontFamily="Helvetica, Arial, sans-serif"
        textAnchor="start"
        opacity={opacity}
      >
        {payload.name}
      </text>
    </g>
  );
};

interface ImpactQuadrantChartProps {
  metricType?: 'csat' | 'resolution';
  onContactReasonClick?: (topic: string, category: string) => void;
  selectedContactReason?: string;
}

export const ImpactQuadrantChart: React.FC<ImpactQuadrantChartProps> = ({ metricType = 'csat', onContactReasonClick, selectedContactReason }) => {
  const currentData = useMemo(() => {
    // Always show main contact reasons (greying out handled in CustomizedDot)
    return metricType === 'csat' ? csatData : resolutionData;
  }, [metricType]);

  return (
    <div className="relative h-[360px] w-full overflow-hidden sm:h-[450px]">
      {/* Axis Labels */}
      <div
        style={{
          position: 'absolute',
          top: '92.631%',
          left: '51.899%',
          transform: 'translate(-50%, -50%)',
          fontSize: '11px',
          fontWeight: 'bold',
          color: '#9CA3AF',
          letterSpacing: '0.5px',
          fontFamily: 'Helvetica, Arial, sans-serif',
          zIndex: 10,
          backgroundColor: 'white',
          padding: '2px 6px',
          userSelect: 'none'
        }}
      >
        {metricType === 'csat' ? 'CSAT IMPACT' : 'RESOLUTION IMPACT'}
      </div>
      <div
        style={{
          position: 'absolute',
          top: '48.853%',
          left: '6.484%',
          transform: 'translate(-50%, -50%) rotate(-90deg)',
          fontSize: '11px',
          fontWeight: 'bold',
          color: '#9CA3AF',
          letterSpacing: '0.5px',
          fontFamily: 'Helvetica, Arial, sans-serif',
          transformOrigin: 'center',
          zIndex: 10,
          backgroundColor: 'white',
          padding: '2px 6px',
          userSelect: 'none'
        }}
      >
        VOLUME CHANGE
      </div>

      {/* Border covers */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '11px', backgroundColor: 'white', zIndex: 20 }}></div>
      <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '16px', backgroundColor: 'white', zIndex: 20 }}></div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 15, bottom: -10, left: 5 }}>
          {/* X-axis: CSAT Impact */}
          <XAxis
            type="number"
            dataKey="csatImpact"
            name="CSAT Impact"
            domain={[0, 100]}
            ticks={[16.67, 50, 83.33]}
            tickFormatter={(value) => {
              if (value < 30) return 'LOW';
              if (value < 60) return 'MED';
              return 'HI';
            }}
            stroke="#0076CE"
            strokeWidth={2}
            tick={{ fontSize: 10, fontWeight: 600, fill: '#9CA3AF', fontFamily: 'Helvetica, Arial, sans-serif' }}
            height={30}
            axisLine={{ stroke: '#0076CE', strokeWidth: 2 }}
          />

          {/* Y-axis: Volume Change */}
          <YAxis
            type="number"
            dataKey="volumeChange"
            name="Volume Change"
            domain={[0, 100]}
            ticks={[16.67, 50, 83.33]}
            tickFormatter={(value) => {
              if (value < 30) return 'LOW';
              if (value < 60) return 'MED';
              return 'HI';
            }}
            stroke="#0076CE"
            strokeWidth={2}
            tick={{ fontSize: 10, fontWeight: 600, fill: '#9CA3AF', fontFamily: 'Helvetica, Arial, sans-serif' }}
            width={40}
            axisLine={{ stroke: '#0076CE', strokeWidth: 2 }}
          />

          {/* Reference lines for quadrants */}
          <ReferenceLine key="ref-y" y={50} stroke="#cbd5e1" strokeDasharray="3 3" />
          <ReferenceLine key="ref-x" x={50} stroke="#cbd5e1" strokeDasharray="3 3" />

          <Tooltip content={(props) => <CustomTooltip {...props} metricType={metricType} />} cursor={{ strokeDasharray: '3 3' }} />

          <Scatter
            key="scatter-chart"
            name="Contact Reasons"
            data={currentData}
            shape={(props: any) => <CustomizedDot {...props} selectedContactReason={selectedContactReason} onClick={(payload: ContactReasonData) => {
              if (onContactReasonClick) {
                onContactReasonClick(payload.name, metricType === 'csat' ? 'CSAT' : 'Resolution');
              }
            }} />}
            dataKey="csatImpact"
            isAnimationActive={false}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
};
