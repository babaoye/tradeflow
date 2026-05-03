import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, Button, Badge, Modal, Input, Select } from '@/components/ui';

export default function TeamPage() {
  const [team, setTeam] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'technician' });

  useEffect(() => {
    fetchTeam();
  }, []);

  async function fetchTeam() {
    try {
      const res = await axios.get('/api/v1/team');
      setTeam(res.data.data);
    } catch (err) {
      console.error('Failed to fetch team', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleInvite() {
    try {
      await axios.post('/api/v1/team/invite', inviteForm);
      setInviteModalOpen(false);
      fetchTeam();
    } catch (err) {
      alert('Failed to invite user');
    }
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Team Management</h1>
        <Button onClick={() => setInviteModalOpen(true)}>Invite Member</Button>
      </div>

      <Card>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-gray-500 uppercase text-xs font-semibold">
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {team.map((member) => (
              <tr key={member.id} className="hover:bg-gray-50">
                <td className="px-4 py-4 font-medium">{member.firstName ? `${member.firstName} ${member.lastName}` : member.email}</td>
                <td className="px-4 py-4 text-gray-600">{member.email}</td>
                <td className="px-4 py-4 capitalize"><Badge variant="outline">{member.role}</Badge></td>
                <td className="px-4 py-4">
                  <Badge variant={member.isActive ? 'success' : 'secondary'}>{member.isActive ? 'Active' : 'Invited'}</Badge>
                </td>
                <td className="px-4 py-4">
                  <Button variant="ghost" size="sm" disabled={member.role === 'admin'}>Edit</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal 
        isOpen={isInviteModalOpen} 
        onClose={() => setInviteModalOpen(false)} 
        title="Invite Team Member"
      >
        <div className="space-y-4 p-4">
          <Input 
            label="Email Address" 
            value={inviteForm.email} 
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInviteForm({ ...inviteForm, email: e.target.value })} 
          />
          <Select 
            label="Role" 
            value={inviteForm.role} 
            onChange={(val) => setInviteForm({ ...inviteForm, role: val })}
            options={[
              { label: 'Technician', value: 'technician' },
              { label: 'Dispatcher', value: 'dispatcher' },
              { label: 'Admin', value: 'admin' },
            ]}
          />
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="secondary" onClick={() => setInviteModalOpen(false)}>Cancel</Button>
            <Button onClick={handleInvite}>Send Invitation</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
