
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";

import Navbar from "../components/layout/Navbar";
import api from "../api/axios";

function AdminDashboard() {
  const navigate = useNavigate();

  const [tickets, setTickets] = useState([]);
  const [agents, setAgents] = useState([]);
  const [users, setUsers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [assigningTicket, setAssigningTicket] = useState(null);
  const [updatingUser, setUpdatingUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [roleFilter, setRoleFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "agent",
  });

  const fetchDashboardData = useCallback(async () => {
    try {

      const [ticketResponse, agentResponse, userResponse] =
        await Promise.all([
          api.get("/tickets/"),
          api.get("/auth/agents"),
          api.get("/admin/users"),
        ]);

      setTickets(ticketResponse.data);
      setAgents(agentResponse.data);
      setUsers(userResponse.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load admin dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

useEffect(() => {
  let cancelled = false;

  Promise.resolve().then(() => {
    if (!cancelled) {
      fetchDashboardData();
    }
  });

  return () => {
    cancelled = true;
  };
}, [fetchDashboardData]);

  const handleAssignment = async (ticketId, agentId) => {
    if (!agentId) return;

    try {
      setAssigningTicket(ticketId);
      setError("");
      setSuccess("");

      const response = await api.patch(
        `/tickets/${ticketId}/assign`,
        {
          assignee_id: agentId,
        }
      );

      setTickets((previousTickets) =>
        previousTickets.map((ticket) =>
          ticket.id === ticketId ? response.data : ticket
        )
      );

      setSuccess("Ticket assigned successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to assign ticket."
      );
    } finally {
      setAssigningTicket(null);
    }
  };

  const handleFormChange = (event) => {
    setFormData((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await api.post("/admin/users", formData);

      setSuccess("Staff account created successfully.");

      setFormData({
        full_name: "",
        email: "",
        password: "",
        role: "agent",
      });

      setDialogOpen(false);

      await fetchDashboardData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to create staff account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user) => {
    try {
      setUpdatingUser(user.id);
      setError("");
      setSuccess("");

      await api.patch(`/admin/users/${user.id}`, {
        is_active: !user.is_active,
      });

      setSuccess(
        `${user.full_name}'s account was ${
          user.is_active ? "deactivated" : "activated"
        }.`
      );

      await fetchDashboardData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update account status."
      );
    } finally {
      setUpdatingUser(null);
    }
  };

  const handleRoleChange = async (user, newRole) => {
    if (newRole === user.role) return;

    try {
      setUpdatingUser(user.id);
      setError("");
      setSuccess("");

      await api.patch(`/admin/users/${user.id}`, {
        role: newRole,
      });

      setSuccess(`${user.full_name}'s role was updated.`);

      await fetchDashboardData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to update user role."
      );
    } finally {
      setUpdatingUser(null);
    }
  };

  const countStatus = (status) =>
    tickets.filter((ticket) => ticket.status === status).length;

  const getPriorityColor = (priority) => {
    const colors = {
      low: "success",
      normal: "info",
      high: "warning",
      urgent: "error",
    };

    return colors[priority] || "default";
  };

  const getStatusColor = (status) => {
    const colors = {
      open: "info",
      in_progress: "warning",
      waiting_on_employee: "secondary",
      resolved: "success",
      closed: "default",
    };

    return colors[status] || "default";
  };

  const formatLabel = (value) => {
    if (!value) return "";

    return value
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const filteredUsers =
    roleFilter === "all"
      ? users
      : users.filter((user) => user.role === roleFilter);

  const activeUsers = users.filter((user) => user.is_active).length;
  const inactiveUsers = users.length - activeUsers;

  const handleRefresh = async () => {
  setSuccess("");
  setLoading(true);
  await fetchDashboardData();
};

  return (
    <>
      <Navbar />

      <Container maxWidth="xl" sx={{ py: 5 }}>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={2}
          mb={4}
        >
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Admin Dashboard
            </Typography>

            <Typography color="text.secondary">
              Manage support tickets, staff accounts and users.
            </Typography>
          </Box>

          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            disabled={loading}
          >
            Refresh
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {success}
          </Alert>
        )}

        {loading ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Ticket statistics */}
            <Typography variant="h5" fontWeight="bold" mb={2}>
              Ticket Overview
            </Typography>

            <Grid container spacing={3}>
              {[
                { label: "Total Tickets", value: tickets.length },
                { label: "Open", value: countStatus("open") },
                {
                  label: "In Progress",
                  value: countStatus("in_progress"),
                },
                {
                  label: "Resolved",
                  value: countStatus("resolved"),
                },
                {
                  label: "Unassigned",
                  value: tickets.filter(
                    (ticket) => !ticket.assignee_id
                  ).length,
                },
                { label: "Available Agents", value: agents.length },
              ].map((stat) => (
                <Grid
                  key={stat.label}
                  size={{ xs: 12, sm: 6, md: 4, lg: 2 }}
                >
                  <Card elevation={2}>
                    <CardContent>
                      <Typography
                        color="text.secondary"
                        variant="body2"
                      >
                        {stat.label}
                      </Typography>

                      <Typography
                        variant="h4"
                        fontWeight="bold"
                        sx={{ mt: 1 }}
                      >
                        {stat.value}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            {/* Ticket management */}
            <Box mt={5} mb={2}>
              <Typography variant="h5" fontWeight="bold">
                Ticket Management
              </Typography>

              <Typography color="text.secondary" variant="body2">
                Assign or reassign tickets to available agents.
              </Typography>
            </Box>

            {tickets.length === 0 ? (
              <Alert severity="info">
                No tickets have been created yet.
              </Alert>
            ) : (
              <TableContainer component={Paper} elevation={2}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Subject</strong></TableCell>
                      <TableCell><strong>Category</strong></TableCell>
                      <TableCell><strong>Status</strong></TableCell>
                      <TableCell><strong>Priority</strong></TableCell>
                      <TableCell><strong>Assignment</strong></TableCell>
                      <TableCell align="center">
                        <strong>Action</strong>
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {tickets.map((ticket) => (
                      <TableRow key={ticket.id} hover>
                        <TableCell>
                          <Typography fontWeight="medium">
                            {ticket.subject}
                          </Typography>

                          <Typography
                            variant="caption"
                            color="text.secondary"
                          >
                            {ticket.id}
                          </Typography>
                        </TableCell>

                        <TableCell>{ticket.category}</TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            label={formatLabel(ticket.status)}
                            color={getStatusColor(ticket.status)}
                          />
                        </TableCell>

                        <TableCell>
                          <Chip
                            size="small"
                            label={formatLabel(ticket.priority)}
                            color={getPriorityColor(ticket.priority)}
                          />
                        </TableCell>

                        <TableCell sx={{ minWidth: 190 }}>
                          <FormControl fullWidth size="small">
                            <InputLabel id={`agent-${ticket.id}`}>
                              Assign Agent
                            </InputLabel>

                            <Select
                              labelId={`agent-${ticket.id}`}
                              value={ticket.assignee_id || ""}
                              label="Assign Agent"
                              disabled={
                                assigningTicket === ticket.id ||
                                agents.length === 0
                              }
                              onChange={(event) =>
                                handleAssignment(
                                  ticket.id,
                                  event.target.value
                                )
                              }
                            >
                              {agents.map((agent) => (
                                <MenuItem
                                  key={agent.id}
                                  value={agent.id}
                                >
                                  {agent.full_name}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>

                          {assigningTicket === ticket.id && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Assigning...
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell align="center">
                          <Button
                            size="small"
                            onClick={() =>
                              navigate(`/tickets/${ticket.id}`)
                            }
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {agents.length === 0 && (
              <Alert severity="warning" sx={{ mt: 3 }}>
                No active agents are available for assignment.
              </Alert>
            )}

            {/* User management */}
            <Box
              mt={6}
              mb={2}
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              flexWrap="wrap"
              gap={2}
            >
              <Box>
                <Typography variant="h5" fontWeight="bold">
                  User Management
                </Typography>

                <Typography color="text.secondary" variant="body2">
                  Create staff accounts and manage user access.
                </Typography>
              </Box>

              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setDialogOpen(true)}
              >
                Create Staff Account
              </Button>
            </Box>

            <Grid container spacing={3} mb={3}>
              {[
                { label: "Total Users", value: users.length },
                { label: "Active Users", value: activeUsers },
                { label: "Inactive Users", value: inactiveUsers },
              ].map((stat) => (
                <Grid
                  key={stat.label}
                  size={{ xs: 12, sm: 4 }}
                >
                  <Card elevation={2}>
                    <CardContent>
                      <Typography
                        color="text.secondary"
                        variant="body2"
                      >
                        {stat.label}
                      </Typography>

                      <Typography
                        variant="h4"
                        fontWeight="bold"
                        sx={{ mt: 1 }}
                      >
                        {stat.value}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>

            <Box mb={2}>
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel id="user-role-filter">
                  Filter by Role
                </InputLabel>

                <Select
                  labelId="user-role-filter"
                  value={roleFilter}
                  label="Filter by Role"
                  onChange={(event) =>
                    setRoleFilter(event.target.value)
                  }
                >
                  <MenuItem value="all">All Users</MenuItem>
                  <MenuItem value="employee">Employees</MenuItem>
                  <MenuItem value="agent">Agents</MenuItem>
                  <MenuItem value="admin">Administrators</MenuItem>
                </Select>
              </FormControl>
            </Box>

            {filteredUsers.length === 0 ? (
              <Alert severity="info">
                No users found for this role.
              </Alert>
            ) : (
              <TableContainer component={Paper} elevation={2}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Name</strong></TableCell>
                      <TableCell><strong>Email</strong></TableCell>
                      <TableCell><strong>Role</strong></TableCell>
                      <TableCell><strong>Status</strong></TableCell>
                      <TableCell><strong>Created</strong></TableCell>
                      <TableCell><strong>Actions</strong></TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id} hover>
                        <TableCell>{user.full_name}</TableCell>

                        <TableCell>{user.email}</TableCell>

                        <TableCell>
                          <FormControl
                            size="small"
                            sx={{ minWidth: 125 }}
                          >
                            <Select
                              value={user.role}
                              disabled={updatingUser === user.id}
                              onChange={(event) =>
                                handleRoleChange(
                                  user,
                                  event.target.value
                                )
                              }
                            >
                              <MenuItem value="employee">
                                Employee
                              </MenuItem>
                              <MenuItem value="agent">
                                Agent
                              </MenuItem>
                              <MenuItem value="admin">
                                Admin
                              </MenuItem>
                            </Select>
                          </FormControl>
                        </TableCell>

                        <TableCell>
                          <Chip
                            label={
                              user.is_active ? "Active" : "Inactive"
                            }
                            color={
                              user.is_active ? "success" : "default"
                            }
                            size="small"
                          />
                        </TableCell>

                        <TableCell>
                          {new Date(
                            user.created_at
                          ).toLocaleDateString()}
                        </TableCell>

                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            color={
                              user.is_active ? "error" : "success"
                            }
                            disabled={updatingUser === user.id}
                            onClick={() => handleToggleActive(user)}
                          >
                            {updatingUser === user.id
                              ? "Updating..."
                              : user.is_active
                                ? "Deactivate"
                                : "Activate"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </>
        )}
      </Container>

      {/* Create staff account dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => !submitting && setDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={handleCreateUser}>
          <DialogTitle>Create Staff Account</DialogTitle>

          <DialogContent>
            <TextField
              fullWidth
              required
              margin="normal"
              label="Full Name"
              name="full_name"
              value={formData.full_name}
              onChange={handleFormChange}
              inputProps={{
                minLength: 2,
                maxLength: 150,
              }}
            />

            <TextField
              fullWidth
              required
              type="email"
              margin="normal"
              label="Email Address"
              name="email"
              value={formData.email}
              onChange={handleFormChange}
            />

            <TextField
              fullWidth
              required
              type="password"
              margin="normal"
              label="Temporary Password"
              name="password"
              value={formData.password}
              onChange={handleFormChange}
              inputProps={{
                minLength: 8,
                maxLength: 128,
              }}
            />

            <FormControl fullWidth margin="normal">
              <InputLabel>Account Role</InputLabel>

              <Select
                name="role"
                value={formData.role}
                label="Account Role"
                onChange={handleFormChange}
              >
                <MenuItem value="agent">Agent</MenuItem>
                <MenuItem value="admin">Administrator</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button
              onClick={() => setDialogOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create Account"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  );
}

export default AdminDashboard;
