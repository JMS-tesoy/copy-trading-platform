/**
 * Accounts Page - Manage MT4/MT5 Accounts
 */

import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Alert from '@mui/material/Alert';
import Tooltip from '@mui/material/Tooltip';

// Icons
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import SettingsIcon from '@mui/icons-material/Settings'; // Added icon for Manage Signal

import MainLayout from '../../layouts/MainLayout';
import Loading from '../../components/common/Loading';
import MasterProfileModal from '../../components/MasterProfileModal'; // <--- NEW IMPORT

import { useAccounts, useToast } from '../../hooks';
import {
  fetchAccounts,
  createAccount,
  regenerateApiToken,
  deleteAccount,
} from '../../store/actions/userActions';

const AccountsPage = () => {
  const dispatch = useDispatch();
  const { accounts, loading } = useAccounts();
  const toast = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [selectedMasterAccount, setSelectedMasterAccount] = useState(null); // <--- NEW STATE
  const [showTokens, setShowTokens] = useState({});
  
  const [formData, setFormData] = useState({
    accountNumber: '',
    broker: '',
    server: '',
    platform: 'MT5',
    isMaster: false,
  });

  useEffect(() => {
    dispatch(fetchAccounts());
  }, [dispatch]);

  const handleAddOpen = () => setAddOpen(true);
  
  const handleAddClose = () => {
    setAddOpen(false);
    setFormData({
      accountNumber: '',
      broker: '',
      server: '',
      platform: 'MT5',
      isMaster: false,
    });
  };

  const handleChange = (e) => {
    const { name, value, checked } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'isMaster' ? checked : value,
    });
  };

  const handleSubmit = async () => {
    if (!formData.accountNumber || !formData.broker || !formData.server) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      await dispatch(createAccount(formData));
      handleAddClose();
      toast.success('Account created successfully');
    } catch (error) {
      // Error handled by action
    }
  };

  const handleCopyToken = (token) => {
    navigator.clipboard.writeText(token);
    toast.success('API token copied to clipboard');
  };

  const handleRegenerateToken = async (accountId) => {
    if (typeof window !== 'undefined' && !window.confirm('Regenerate API token? Your EA will need to be updated.')) {
      return;
    }

    try {
      await dispatch(regenerateApiToken(accountId));
      toast.success('Token regenerated');
    } catch (error) {
      // Error handled by action
    }
  };

  const handleDelete = async (accountId) => {
    if (typeof window !== 'undefined' && !window.confirm('Delete this account? This action cannot be undone.')) {
      return;
    }

    try {
      await dispatch(deleteAccount(accountId));
      toast.success('Account deleted');
    } catch (error) {
      // Error handled by action
    }
  };

  const toggleShowToken = (accountId) => {
    setShowTokens({
      ...showTokens,
      [accountId]: !showTokens[accountId],
    });
  };

  if (loading) {
    return (
      <MainLayout>
        <Loading text="Loading accounts..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h4" fontWeight="bold">
          MT Accounts
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddOpen}
        >
          Add Account
        </Button>
      </Box>

      {accounts.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h6" color="text.secondary" mb={2}>
              No accounts added yet
            </Typography>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Add your MT4/MT5 account to start copy trading
            </Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={handleAddOpen}>
              Add Your First Account
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {accounts.map((account) => (
            <Grid item xs={12} md={6} key={account.id}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                    <Box>
                      <Typography variant="h6" fontWeight="bold">
                        {account.accountNumber}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {account.broker} • {account.server}
                      </Typography>
                    </Box>
                    <Box display="flex" gap={1}>
                      <Chip
                        label={account.platform}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                      {account.isMaster && (
                        <Chip label="Master" size="small" color="secondary" />
                      )}
                    </Box>
                  </Box>

                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Balance
                      </Typography>
                      <Typography variant="h6">
                        ${Number(account.balance || 0).toFixed(2)}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">
                        Equity
                      </Typography>
                      <Typography variant="h6">
                        ${Number(account.equity || 0).toFixed(2)}
                      </Typography>
                    </Grid>
                  </Grid>

                  <Box
                    sx={{
                      p: 2,
                      bgcolor: 'background.default',
                      borderRadius: 2,
                      mb: 2,
                    }}
                  >
                    <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                      API Token (for EA configuration)
                    </Typography>
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: 'monospace',
                          flexGrow: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {showTokens[account.id]
                          ? account.apiToken
                          : '••••••••••••••••••••••••••••••••'}
                      </Typography>
                      <Tooltip title={showTokens[account.id] ? 'Hide' : 'Show'}>
                        <IconButton
                          size="small"
                          onClick={() => toggleShowToken(account.id)}
                        >
                          {showTokens[account.id] ? (
                            <VisibilityOffIcon fontSize="small" />
                          ) : (
                            <VisibilityIcon fontSize="small" />
                          )}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Copy">
                        <IconButton
                          size="small"
                          onClick={() => handleCopyToken(account.apiToken)}
                        >
                          <ContentCopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Regenerate">
                        <IconButton
                          size="small"
                          onClick={() => handleRegenerateToken(account.id)}
                        >
                          <RefreshIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>

                  {/* ACTION BUTTONS */}
                  <Box display="flex" justifyContent="space-between" alignItems="center" mt={2}>
                    {/* MANAGE SIGNAL BUTTON - Only for Masters */}
                    {account.isMaster ? (
                        <Button 
                        size="small" 
                        variant="outlined" 
                        color="success"
                        startIcon={<SettingsIcon />}
                        onClick={() => setSelectedMasterAccount(account)}
                        >
                        Manage Signal
                        </Button>
                    ) : (
                        <Box /> /* Spacer if not master */
                    )}

                    <Button
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => handleDelete(account.id)}
                    >
                      Delete
                    </Button>
                  </Box>
                  
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Add Account Dialog */}
      <Dialog open={addOpen} onClose={handleAddClose} maxWidth="sm" fullWidth>
        <DialogTitle>Add MT Account</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 3, mt: 1 }}>
            You'll receive an API token to configure your Expert Advisor.
          </Alert>

          <TextField
            fullWidth
            label="Account Number"
            name="accountNumber"
            value={formData.accountNumber}
            onChange={handleChange}
            required
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            label="Broker"
            name="broker"
            value={formData.broker}
            onChange={handleChange}
            required
            placeholder="e.g., IC Markets, FTMO"
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            label="Server"
            name="server"
            value={formData.server}
            onChange={handleChange}
            required
            placeholder="e.g., ICMarkets-Live01"
            sx={{ mb: 2 }}
          />

          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Platform</InputLabel>
            <Select
              name="platform"
              value={formData.platform}
              label="Platform"
              onChange={handleChange}
            >
              <MenuItem value="MT5">MetaTrader 5</MenuItem>
              <MenuItem value="MT4">MetaTrader 4</MenuItem>
            </Select>
          </FormControl>

          <FormControlLabel
            control={
              <Switch
                name="isMaster"
                checked={formData.isMaster}
                onChange={handleChange}
              />
            }
            label="Register as Master (Signal Provider)"
          />

          {formData.isMaster && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Master accounts can share signals with followers. You'll need to
              create a Master Profile after registering.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleAddClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit}>
            Add Account
          </Button>
        </DialogActions>
      </Dialog>

      {/* --- NEW: Master Profile Modal --- */}
      {selectedMasterAccount && (
        <MasterProfileModal
          open={!!selectedMasterAccount}
          onClose={() => setSelectedMasterAccount(null)}
          account={selectedMasterAccount}
        />
      )}

    </MainLayout>
  );
};

export default AccountsPage;

export const Head = () => <title>Accounts | Copy Trading Platform</title>;