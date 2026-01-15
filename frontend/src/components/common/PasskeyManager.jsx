/**
 * PasskeyManager Component
 * Allows users to view, add, rename, and delete their passkeys
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  Chip,
  Alert,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import LaptopIcon from '@mui/icons-material/Laptop';
import DevicesIcon from '@mui/icons-material/Devices';
import CloudIcon from '@mui/icons-material/Cloud';
import usePasskey, { isPasskeySupported, isPlatformAuthenticatorAvailable } from '../../hooks/usePasskey';

/**
 * Get device icon based on device name
 */
const getDeviceIcon = (deviceName) => {
  if (!deviceName) return <DevicesIcon />;
  
  const name = deviceName.toLowerCase();
  if (name.includes('iphone') || name.includes('android') || name.includes('phone')) {
    return <PhoneIphoneIcon />;
  }
  if (name.includes('mac') || name.includes('windows') || name.includes('linux')) {
    return <LaptopIcon />;
  }
  return <DevicesIcon />;
};

/**
 * Format date for display
 */
const formatDate = (dateString) => {
  if (!dateString) return 'Never';
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * PasskeyManager Component
 */
const PasskeyManager = () => {
  const { addPasskey, listPasskeys, deletePasskey, renamePasskey, loading, error } = usePasskey();
  
  const [passkeys, setPasskeys] = useState([]);
  const [loadingPasskeys, setLoadingPasskeys] = useState(true);
  const [isAvailable, setIsAvailable] = useState(false);
  
  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [selectedPasskey, setSelectedPasskey] = useState(null);
  const [newName, setNewName] = useState('');
  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Check availability and load passkeys
  useEffect(() => {
    const init = async () => {
      // Check if passkeys are supported
      if (isPasskeySupported()) {
        const platformAvailable = await isPlatformAuthenticatorAvailable();
        setIsAvailable(platformAvailable);
      }
      
      // Load passkeys
      try {
        const data = await listPasskeys();
        setPasskeys(data);
      } catch (err) {
        console.error('Failed to load passkeys:', err);
      } finally {
        setLoadingPasskeys(false);
      }
    };
    
    init();
  }, [listPasskeys]);

  // Refresh passkeys
  const refreshPasskeys = useCallback(async () => {
    try {
      const data = await listPasskeys();
      setPasskeys(data);
    } catch (err) {
      console.error('Failed to refresh passkeys:', err);
    }
  }, [listPasskeys]);

  // Handle add passkey
  const handleAddPasskey = async () => {
    setActionError(null);
    setActionSuccess(null);
    
    try {
      const result = await addPasskey();
      setActionSuccess('Passkey added successfully!');
      await refreshPasskeys();
    } catch (err) {
      setActionError(err.message);
    }
  };

  // Handle delete passkey
  const handleDeleteClick = (passkey) => {
    setSelectedPasskey(passkey);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedPasskey) return;
    
    setActionError(null);
    setActionSuccess(null);
    
    try {
      await deletePasskey(selectedPasskey.id);
      setActionSuccess('Passkey deleted successfully!');
      await refreshPasskeys();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setDeleteDialogOpen(false);
      setSelectedPasskey(null);
    }
  };

  // Handle rename passkey
  const handleRenameClick = (passkey) => {
    setSelectedPasskey(passkey);
    setNewName(passkey.deviceName || '');
    setRenameDialogOpen(true);
  };

  const handleRenameConfirm = async () => {
    if (!selectedPasskey || !newName.trim()) return;
    
    setActionError(null);
    setActionSuccess(null);
    
    try {
      await renamePasskey(selectedPasskey.id, newName.trim());
      setActionSuccess('Passkey renamed successfully!');
      await refreshPasskeys();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setRenameDialogOpen(false);
      setSelectedPasskey(null);
      setNewName('');
    }
  };

  // Clear messages after delay
  useEffect(() => {
    if (actionSuccess || actionError) {
      const timer = setTimeout(() => {
        setActionSuccess(null);
        setActionError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess, actionError]);

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <FingerprintIcon color="primary" />
            <Typography variant="h6">Passkeys</Typography>
          </Box>
          
          {isAvailable && (
            <Button
              variant="contained"
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <AddIcon />}
              onClick={handleAddPasskey}
              disabled={loading}
              size="small"
            >
              Add Passkey
            </Button>
          )}
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Passkeys let you sign in with your fingerprint, face, or device PIN instead of a password.
        </Typography>

        {/* Status messages */}
        {actionSuccess && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setActionSuccess(null)}>
            {actionSuccess}
          </Alert>
        )}
        
        {(actionError || error) && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
            {actionError || error}
          </Alert>
        )}

        {/* Not supported message */}
        {!isPasskeySupported() && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Passkeys are not supported in this browser. Try using Chrome, Safari, or Edge.
          </Alert>
        )}

        {/* Loading state */}
        {loadingPasskeys ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : passkeys.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <FingerprintIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
            <Typography color="text.secondary">
              No passkeys registered yet.
            </Typography>
            {isAvailable && (
              <Typography variant="body2" color="text.secondary">
                Click "Add Passkey" to set up passwordless login.
              </Typography>
            )}
          </Box>
        ) : (
          <List>
            {passkeys.map((passkey) => (
              <ListItem
                key={passkey.id}
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  mb: 1,
                }}
              >
                <ListItemIcon>
                  {getDeviceIcon(passkey.deviceName)}
                </ListItemIcon>
                
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {passkey.deviceName || 'Unnamed Passkey'}
                      {passkey.credentialBackedUp && (
                        <Tooltip title="Synced to cloud (available on other devices)">
                          <CloudIcon fontSize="small" color="primary" />
                        </Tooltip>
                      )}
                    </Box>
                  }
                  secondary={
                    <>
                      Added {formatDate(passkey.createdAt)}
                      {passkey.lastUsedAt && ` • Last used ${formatDate(passkey.lastUsedAt)}`}
                    </>
                  }
                />
                
                <ListItemSecondaryAction>
                  <Tooltip title="Rename">
                    <IconButton 
                      edge="end" 
                      onClick={() => handleRenameClick(passkey)}
                      sx={{ mr: 1 }}
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  
                  <Tooltip title="Delete">
                    <IconButton 
                      edge="end" 
                      onClick={() => handleDeleteClick(passkey)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Delete Passkey?</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Are you sure you want to delete "{selectedPasskey?.deviceName || 'this passkey'}"?
              You won't be able to use it to sign in anymore.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleDeleteConfirm} color="error" variant="contained">
              Delete
            </Button>
          </DialogActions>
        </Dialog>

        {/* Rename Dialog */}
        <Dialog open={renameDialogOpen} onClose={() => setRenameDialogOpen(false)}>
          <DialogTitle>Rename Passkey</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Device Name"
              fullWidth
              variant="outlined"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., iPhone 15, MacBook Pro"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRenameDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleRenameConfirm} 
              variant="contained"
              disabled={!newName.trim()}
            >
              Save
            </Button>
          </DialogActions>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default PasskeyManager;
