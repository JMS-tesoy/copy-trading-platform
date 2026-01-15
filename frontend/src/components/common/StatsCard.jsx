/**
 * Stats Card Component
 * Displays a statistic with label and optional trend
 */

import React from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

const StatsCard = ({
  title,
  value,
  subtitle,
  trend,
  trendValue,
  icon,
  color = 'primary',
}) => {
  const isPositiveTrend = trend === 'up';
  const trendColor = isPositiveTrend ? 'success.main' : 'error.main';

  return (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {title}
            </Typography>
            <Typography variant="h4" fontWeight="bold" color={`${color}.main`}>
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          {icon && (
            <Box
              sx={{
                p: 1,
                borderRadius: 2,
                backgroundColor: `${color}.main`,
                opacity: 0.1,
              }}
            >
              {React.cloneElement(icon, { sx: { color: `${color}.main` } })}
            </Box>
          )}
        </Box>

        {trend && trendValue && (
          <Box display="flex" alignItems="center" mt={2} gap={0.5}>
            {isPositiveTrend ? (
              <TrendingUpIcon sx={{ color: trendColor, fontSize: 16 }} />
            ) : (
              <TrendingDownIcon sx={{ color: trendColor, fontSize: 16 }} />
            )}
            <Typography variant="caption" sx={{ color: trendColor }}>
              {trendValue}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              vs last period
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default StatsCard;
