/**
 * Settings Page
 */

import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Alert from '@mui/material/Alert';

import MainLayout from '../../layouts/MainLayout';
import { useAuth, useToast } from '../../hooks';
import { selectSettings } from '../../store/selectors';
import { SETTINGS_ACTIONS } from '../../reducers/settingsReducer';
// --- NEW IMPORT: Import the update action ---
import { updateProfile } from '../../store/actions/userActions';

const SettingsPage = () => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const settings = useSelector(selectSettings);
  const toast = useToast();
  
  // Local state for loading status
  const [loading, setLoading] = useState(false);

  // Initialize form
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });

  // --- FIX: Load user data when component mounts ---
  useEffect(() => {
    if (user) {
      setProfile({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
      });
    }
  }, [user]);

  const [notifications, setNotifications] = useState({
    email: true,
    trades: true,
    ...(settings?.notifications || {}),
  });

  const [defaults, setDefaults] = useState({
    defaultRiskPercent: settings?.defaultRiskPercent || 1,
    defaultLotMultiplier: settings?.defaultLotMultiplier || 1,
  });

  const handleProfileChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handleNotificationChange = (e) => {
    const newNotifications = {
      ...notifications,
      [e.target.name]: e.target.checked,
    };
    setNotifications(newNotifications);
    dispatch({
      type: SETTINGS_ACTIONS.UPDATE_NOTIFICATIONS,
      payload: newNotifications,
    });
    toast.success('Notification preferences saved');
  };

  const handleDefaultsChange = (e) => {
    setDefaults({
      ...defaults,
      [e.target.name]: Number(e.target.value),
    });
  };

  const handleSaveDefaults = () => {
    dispatch({
      type: SETTINGS_ACTIONS.UPDATE_DEFAULTS,
      payload: defaults,
    });
    toast.success('Default settings saved');
  };

  // --- FIX: Implement the save logic ---
  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      // Dispatch the action to the backend
      await dispatch(updateProfile({
        firstName: profile.firstName,
        lastName: profile.lastName
      }));
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <Typography variant="h4" fontWeight="bold" mb={4}>
        Settings
      </Typography>

      <Grid container spacing={3}>
        {/* Profile Settings */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={3}>
                Profile
              </Typography>

              <TextField
                fullWidth
                label="First Name"
                name="firstName"
                value={profile.firstName}
                onChange={handleProfileChange}
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="Last Name"
                name="lastName"
                value={profile.lastName}
                onChange={handleProfileChange}
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="Email"
                name="email"
                value={profile.email}
                disabled
                sx={{ mb: 3 }}
                helperText="Email cannot be changed"
              />

              <Button 
                variant="contained" 
                onClick={handleSaveProfile}
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Profile'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Trading Defaults */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={3}>
                Trading Defaults
              </Typography>

              <TextField
                fullWidth
                label="Default Risk %"
                name="defaultRiskPercent"
                type="number"
                value={defaults.defaultRiskPercent}
                onChange={handleDefaultsChange}
                inputProps={{ min: 0.1, max: 10, step: 0.1 }}
                helperText="Default risk percentage for new subscriptions"
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="Default Lot Multiplier"
                name="defaultLotMultiplier"
                type="number"
                value={defaults.defaultLotMultiplier}
                onChange={handleDefaultsChange}
                inputProps={{ min: 0.1, max: 10, step: 0.1 }}
                helperText="Default lot multiplier for new subscriptions"
                sx={{ mb: 3 }}
              />

              <Button variant="contained" onClick={handleSaveDefaults}>
                Save Defaults
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Notifications */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" mb={3}>
                Notifications
              </Typography>

              <FormControlLabel
                control={
                  <Switch
                    name="email"
                    checked={notifications.email}
                    onChange={handleNotificationChange}
                  />
                }
                label="Email Notifications"
                sx={{ display: 'block', mb: 2 }}
              />

              <FormControlLabel
                control={
                  <Switch
                    name="trades"
                    checked={notifications.trades}
                    onChange={handleNotificationChange}
                  />
                }
                label="Trade Execution Alerts"
                sx={{ display: 'block' }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Danger Zone */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderColor: 'error.main', borderWidth: 1, borderStyle: 'solid' }}>
            <CardContent>
              <Typography variant="h6" fontWeight="bold" color="error" mb={2}>
                Danger Zone
              </Typography>

              <Alert severity="warning" sx={{ mb: 3 }}>
                These actions are irreversible. Please proceed with caution.
              </Alert>

              <Button variant="outlined" color="error" fullWidth>
                Delete Account
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </MainLayout>
  );
};

export default SettingsPage;

export const Head = () => <title>Settings | Copy Trading Platform</title>;