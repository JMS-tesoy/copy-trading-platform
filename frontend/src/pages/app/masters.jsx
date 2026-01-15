/**
 * Masters Page - Browse Signal Providers
 */

import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';

import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PeopleIcon from '@mui/icons-material/People';

import MainLayout from '../../layouts/MainLayout';
import Loading from '../../components/common/Loading';
import { useMasters, useAccounts, useToast } from '../../hooks';
import { fetchMasters, setMastersFilters } from '../../store/actions/viewsActions';
import { subscribe, fetchSubscriptions } from '../../store/actions/userActions';

const sortOptions = [
  { value: 'profit', label: 'Highest Profit' },
  { value: 'winRate', label: 'Best Win Rate' },
  { value: 'followers', label: 'Most Followers' },
  { value: 'newest', label: 'Newest' },
];

const MastersPage = () => {
  const dispatch = useDispatch();
  const { masters, filters, loading } = useMasters();
  const { followerAccounts } = useAccounts();
  const toast = useToast();

  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [selectedMaster, setSelectedMaster] = useState(null);
  const [subscribeForm, setSubscribeForm] = useState({
    followerAccountId: '',
    lotMultiplier: 1,
    maxLotSize: 1,
  });

  useEffect(() => {
    dispatch(fetchMasters({ sortBy: filters.sortBy }));
  }, [dispatch, filters.sortBy]);

  const handleSortChange = (e) => {
    dispatch(setMastersFilters({ sortBy: e.target.value }));
  };

  const handleSubscribeClick = (master) => {
    setSelectedMaster(master);
    setSubscribeOpen(true);
  };

  const handleSubscribeClose = () => {
    setSubscribeOpen(false);
    setSelectedMaster(null);
    setSubscribeForm({
      followerAccountId: '',
      lotMultiplier: 1,
      maxLotSize: 1,
    });
  };

  const handleSubscribeSubmit = async () => {
    if (!subscribeForm.followerAccountId) {
      toast.error('Please select an account');
      return;
    }

    try {
      await dispatch(
        subscribe({
          masterProfileId: selectedMaster.id,
          ...subscribeForm,
        })
      );
      dispatch(fetchSubscriptions());
      handleSubscribeClose();
    } catch (error) {
      // Error handled by action
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <Loading text="Loading signal providers..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h4" fontWeight="bold">
          Signal Providers
        </Typography>
        <TextField
          select
          size="small"
          value={filters.sortBy}
          onChange={handleSortChange}
          sx={{ minWidth: 180 }}
        >
          {sortOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {masters.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h6" color="text.secondary">
              No signal providers available yet.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {masters.map((master) => (
            <Grid item xs={12} sm={6} md={4} key={master.id}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <CardContent sx={{ flexGrow: 1 }}>
                  <Box display="flex" alignItems="center" gap={2} mb={2}>
                    <Avatar
                      src={master.avatarUrl}
                      sx={{ width: 56, height: 56, bgcolor: 'primary.main' }}
                    >
                      {master.displayName?.[0] || 'M'}
                    </Avatar>
                    <Box>
                      <Typography variant="h6" fontWeight="bold">
                        {master.displayName}
                      </Typography>
                      <Box display="flex" gap={1}>
                        <Chip
                          icon={<PeopleIcon />}
                          label={`${master.followerCount}/${master.maxFollowers}`}
                          size="small"
                        />
                      </Box>
                    </Box>
                  </Box>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      mb: 2,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {master.description || 'No description provided.'}
                  </Typography>

                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Total Profit
                      </Typography>
                      <Typography
                        variant="h6"
                        fontWeight="bold"
                        color={
                          Number(master.totalProfitPercent) >= 0
                            ? 'success.main'
                            : 'error.main'
                        }
                      >
                        {Number(master.totalProfitPercent).toFixed(1)}%
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Win Rate
                      </Typography>
                      <Typography variant="h6" fontWeight="bold">
                        {Number(master.winRate).toFixed(1)}%
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Total Trades
                      </Typography>
                      <Typography variant="body1">{master.totalTrades}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Max Drawdown
                      </Typography>
                      <Typography variant="body1" color="error.main">
                        {Number(master.maxDrawdown).toFixed(1)}%
                      </Typography>
                    </Grid>
                  </Grid>

                  {(Number(master.monthlyFee) > 0 ||
                    Number(master.profitSharePercent) > 0) && (
                    <Box mt={2} pt={2} borderTop="1px solid" borderColor="divider">
                      <Typography variant="caption" color="text.secondary">
                        Pricing:{' '}
                        {Number(master.monthlyFee) > 0 &&
                          `$${master.monthlyFee}/mo`}
                        {Number(master.monthlyFee) > 0 &&
                          Number(master.profitSharePercent) > 0 &&
                          ' + '}
                        {Number(master.profitSharePercent) > 0 &&
                          `${master.profitSharePercent}% profit share`}
                      </Typography>
                    </Box>
                  )}
                </CardContent>

                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => handleSubscribeClick(master)}
                    disabled={master.followerCount >= master.maxFollowers}
                  >
                    {master.followerCount >= master.maxFollowers
                      ? 'Full'
                      : 'Subscribe'}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Subscribe Dialog */}
      <Dialog open={subscribeOpen} onClose={handleSubscribeClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          Subscribe to {selectedMaster?.displayName}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Trading Account</InputLabel>
              <Select
                value={subscribeForm.followerAccountId}
                label="Trading Account"
                onChange={(e) =>
                  setSubscribeForm({
                    ...subscribeForm,
                    followerAccountId: e.target.value,
                  })
                }
              >
                {followerAccounts.map((acc) => (
                  <MenuItem key={acc.id} value={acc.id}>
                    {acc.accountNumber} - {acc.broker} ({acc.platform})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Lot Multiplier"
              type="number"
              value={subscribeForm.lotMultiplier}
              onChange={(e) =>
                setSubscribeForm({
                  ...subscribeForm,
                  lotMultiplier: Number(e.target.value),
                })
              }
              inputProps={{ min: 0.01, max: 10, step: 0.1 }}
              helperText="1 = same lot size as master, 0.5 = half, 2 = double"
              sx={{ mb: 3 }}
            />

            <TextField
              fullWidth
              label="Maximum Lot Size"
              type="number"
              value={subscribeForm.maxLotSize}
              onChange={(e) =>
                setSubscribeForm({
                  ...subscribeForm,
                  maxLotSize: Number(e.target.value),
                })
              }
              inputProps={{ min: 0.01, max: 100, step: 0.1 }}
              helperText="Maximum lot size per trade regardless of multiplier"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleSubscribeClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSubscribeSubmit}>
            Subscribe
          </Button>
        </DialogActions>
      </Dialog>
    </MainLayout>
  );
};

export default MastersPage;

export const Head = () => <title>Signal Providers | Copy Trading Platform</title>;
