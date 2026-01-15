/**
 * Subscriptions Page - Manage Your Subscriptions
 */

import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Grid from '@mui/material/Grid';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';

import MoreVertIcon from '@mui/icons-material/MoreVert';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import StopIcon from '@mui/icons-material/Stop';
import SettingsIcon from '@mui/icons-material/Settings';

import MainLayout from '../../layouts/MainLayout';
import Loading from '../../components/common/Loading';
import { useSubscriptions, useToast } from '../../hooks';
import {
  fetchSubscriptions,
  updateSubscription,
  pauseSubscription,
  resumeSubscription,
  cancelSubscription,
} from '../../store/actions/userActions';

const SubscriptionsPage = () => {
  const dispatch = useDispatch();
  const { subscriptions, loading } = useSubscriptions();
  const toast = useToast();

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedSub, setSelectedSub] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    lotMultiplier: 1,
    maxLotSize: 1,
    maxOpenTrades: 10,
    copyStopLoss: true,
    copyTakeProfit: true,
  });

  useEffect(() => {
    dispatch(fetchSubscriptions());
  }, [dispatch]);

  const handleMenuOpen = (event, subscription) => {
    setMenuAnchor(event.currentTarget);
    setSelectedSub(subscription);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedSub(null);
  };

  const handlePause = async () => {
    handleMenuClose();
    try {
      await dispatch(pauseSubscription(selectedSub.id));
    } catch (error) {
      // Error handled by action
    }
  };

  const handleResume = async () => {
    handleMenuClose();
    try {
      await dispatch(resumeSubscription(selectedSub.id));
    } catch (error) {
      // Error handled by action
    }
  };

  const handleCancel = async () => {
    handleMenuClose();
    // --- FIXED: Added window. prefix ---
    if (!window.confirm('Cancel this subscription? You will stop receiving signals.')) {
      return;
    }
    try {
      await dispatch(cancelSubscription(selectedSub.id));
    } catch (error) {
      // Error handled by action
    }
  };

  const handleEditOpen = () => {
    handleMenuClose();
    setEditForm({
      lotMultiplier: Number(selectedSub.lotMultiplier),
      maxLotSize: Number(selectedSub.maxLotSize),
      maxOpenTrades: selectedSub.maxOpenTrades,
      copyStopLoss: selectedSub.copyStopLoss,
      copyTakeProfit: selectedSub.copyTakeProfit,
    });
    setEditOpen(true);
  };

  const handleEditClose = () => {
    setEditOpen(false);
  };

  const handleEditChange = (e) => {
    const { name, value, checked, type } = e.target;
    setEditForm({
      ...editForm,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleEditSubmit = async () => {
    try {
      await dispatch(updateSubscription(selectedSub.id, editForm));
      handleEditClose();
    } catch (error) {
      // Error handled by action
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'PAUSED':
        return 'warning';
      case 'CANCELLED':
        return 'error';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <Loading text="Loading subscriptions..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h4" fontWeight="bold">
          My Subscriptions
        </Typography>
      </Box>

      {subscriptions.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h6" color="text.secondary" mb={2}>
              No active subscriptions
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Browse signal providers and subscribe to start copy trading
            </Typography>
            <Button variant="contained" href="/app/masters">
              Browse Signal Providers
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Master</TableCell>
                <TableCell>Account</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Lot Mult.</TableCell>
                <TableCell align="right">Max Lot</TableCell>
                <TableCell align="right">Trades</TableCell>
                <TableCell align="right">Profit</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {subscriptions.map((sub) => (
                <TableRow key={sub.id}>
                  <TableCell>
                    <Typography fontWeight="medium">
                      {sub.masterProfile?.displayName || 'Unknown'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {sub.followerAccount?.accountNumber}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {sub.followerAccount?.broker}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={sub.status}
                      size="small"
                      color={getStatusColor(sub.status)}
                    />
                  </TableCell>
                  <TableCell align="right">{sub.lotMultiplier}x</TableCell>
                  <TableCell align="right">{sub.maxLotSize}</TableCell>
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
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={(e) => handleMenuOpen(e, sub)}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Actions Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleEditOpen}>
          <SettingsIcon fontSize="small" sx={{ mr: 1 }} />
          Settings
        </MenuItem>
        {selectedSub?.status === 'ACTIVE' ? (
          <MenuItem onClick={handlePause}>
            <PauseIcon fontSize="small" sx={{ mr: 1 }} />
            Pause
          </MenuItem>
        ) : selectedSub?.status === 'PAUSED' ? (
          <MenuItem onClick={handleResume}>
            <PlayArrowIcon fontSize="small" sx={{ mr: 1 }} />
            Resume
          </MenuItem>
        ) : null}
        <MenuItem onClick={handleCancel} sx={{ color: 'error.main' }}>
          <StopIcon fontSize="small" sx={{ mr: 1 }} />
          Cancel Subscription
        </MenuItem>
      </Menu>

      {/* Edit Settings Dialog */}
      <Dialog open={editOpen} onClose={handleEditClose} maxWidth="sm" fullWidth>
        <DialogTitle>Subscription Settings</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Grid container spacing={3}>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Lot Multiplier"
                  name="lotMultiplier"
                  type="number"
                  value={editForm.lotMultiplier}
                  onChange={handleEditChange}
                  inputProps={{ min: 0.01, max: 10, step: 0.1 }}
                  helperText="Multiplier for master's lot size"
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  label="Maximum Lot Size"
                  name="maxLotSize"
                  type="number"
                  value={editForm.maxLotSize}
                  onChange={handleEditChange}
                  inputProps={{ min: 0.01, max: 100, step: 0.1 }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Max Open Trades"
                  name="maxOpenTrades"
                  type="number"
                  value={editForm.maxOpenTrades}
                  onChange={handleEditChange}
                  inputProps={{ min: 1, max: 100 }}
                  helperText="Maximum concurrent trades from this master"
                />
              </Grid>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Switch
                      name="copyStopLoss"
                      checked={editForm.copyStopLoss}
                      onChange={handleEditChange}
                    />
                  }
                  label="Copy Stop Loss"
                />
              </Grid>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Switch
                      name="copyTakeProfit"
                      checked={editForm.copyTakeProfit}
                      onChange={handleEditChange}
                    />
                  }
                  label="Copy Take Profit"
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleEditClose}>Cancel</Button>
          <Button variant="contained" onClick={handleEditSubmit}>
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </MainLayout>
  );
};

export default SubscriptionsPage;

export const Head = () => <title>Subscriptions | Copy Trading Platform</title>;