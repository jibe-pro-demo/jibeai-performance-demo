import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, ResponsiveContainerProps } from 'recharts';

export const SafeResponsiveContainer = (props: ResponsiveContainerProps) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Small delay to ensure layout is computed
    const timer = requestAnimationFrame(() => {
        setMounted(true);
    });
    return () => cancelAnimationFrame(timer);
  }, []);

  if (!mounted) {
      return (
          <div
            style={{
                width: props.width ?? '100%',
                height: props.height ?? '100%',
                minHeight: props.minHeight,
                minWidth: props.minWidth
            }}
          />
      );
  }

  return <ResponsiveContainer {...props} />;
};
