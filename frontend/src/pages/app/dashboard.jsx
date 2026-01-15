/**
 * Dashboard Page
 */

import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Chip from '@mui/material/Chip';

import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import PeopleIcon from '@mui/icons-material/People';

import MainLayout from '../../layouts/MainLayout';
import StatsCard from '../../components/common/StatsCard';
import Loading from '../../components/common/Loading';
import { useSubscriptions, useAccounts } from '../../hooks';
import { fetchSubscriptions, fetchAccounts } from '../../store/actions/userActions';

const DashboardPage = () => {
  const dispatch = useDispatch();
  const { subscriptions, totalProfit, totalTrades, loading: subsLoading } = useSubscriptions();
  const { accounts, loading: accsLoading } = useAccounts();

  useEffect(() => {
    dispatch(fetchSubscriptions());
    dispatch(fetchAccounts());
  }, [dispatch]);

  const loading = subsLoading || accsLoading;

  // Calculate stats
  const activeSubscriptions = subscriptions.filter((s) => s.status === 'ACTIVE');
  const totalBalance = accounts.reduce(
    (sum, acc) => sum + Number(acc.balance || 0),
    0
  );

  if (loading) {
    return (
      <MainLayout>
        <Loading text="Loading dashboard..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Typography variant="h4" fontWeight="bold" mb={4}>
        Dashboard
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Total Profit"
            value={`$${totalProfit.toFixed(2)}`}
            trend={totalProfit >= 0 ? 'up' : 'down'}
            trendValue={`${totalProfit >= 0 ? '+' : ''}${totalProfit.toFixed(2)}`}
            icon={<TrendingUpIcon />}
            color={totalProfit >= 0 ? 'success' : 'error'}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Total Balance"
            value={`$${totalBalance.toFixed(2)}`}
            subtitle={`${accounts.length} account(s)`}
            icon={<AccountBalanceIcon />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Total Trades"
            value={totalTrades}
            subtitle="All time"
            icon={<SwapHorizIcon />}
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Active Subscriptions"
            value={activeSubscriptions.length}
            subtitle={`${subscriptions.length} total`}
            icon={<PeopleIcon />}
            color="secondary"
          />
        </Grid>
      </Grid>

      {/* Subscriptions Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight="bold" mb={3}>
            Your Subscriptions
          </Typography>

          {subscriptions.length === 0 ? (
            <Box textAlign="center" py={4}>
              <Typography variant="body1" color="text.secondary">
                You haven't subscribed to any masters yet.
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={1}>
                Browse signal providers and start copying trades!
              </Typography>
            </Box>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Master</TableCell>
                  <TableCell>Account</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Lot Multiplier</TableCell>
                  <TableCell align="right">Trades</TableCell>
                  <TableCell align="right">Profit</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {subscriptions.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell>
                      <Typography fontWeight="medium">
                        {sub.masterProfile?.displayName || 'Unknown Master'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {sub.followerAccount?.accountNumber} ({sub.followerAccount?.broker})
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={sub.status}
                        size="small"
                        color={
                          sub.status === 'ACTIVE'
                            ? 'success'
                            : sub.status === 'PAUSED'
                            ? 'warning'
                            : 'default'
                        }
                      />
                    </TableCell>
                    <TableCell align="right">{sub.lotMultiplier}x</TableCell>
                    <TableCell align="right">{sub.totalTrades}</TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        color:
                          Number(sub.totalProfit) >= 0
                            ? 'success.main'
                            : 'error.main',
                        fontWeight: 'bold',
                      }}
                    >
                      ${Number(sub.totalProfit || 0).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </MainLayout>
  );
};

export default DashboardPage;

export const Head = () => <title>Dashboard | Copy Trading Platform</title>;
