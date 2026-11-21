'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { CheckCircle2, Send } from 'lucide-react';

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  currentFloor: string;
}

export const EnquiryModal: React.FC<EnquiryModalProps> = ({
  isOpen,
  onClose,
  projectName,
  currentFloor,
}) => {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    preferredFloor: currentFloor,
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleReset}
      title="Request a Private Consultation"
      subtitle={`${projectName} • Sales Gallery & Virtual Tour`}
      maxWidth="max-w-lg"
    >
      {submitted ? (
        <div className="py-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#C2A177] mx-auto animate-pulse" />
          <h4 className="text-xl font-light text-white">Consultation Request Received</h4>
          <p className="text-sm text-white/70 max-w-sm mx-auto font-light leading-relaxed">
            Thank you for your interest in {projectName}. Our dedicated private client advisor will contact you within 24 hours to arrange an exclusive presentation.
          </p>
          <div className="pt-4">
            <Button variant="primary" onClick={handleReset}>
              Return to Experience
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-sm font-light">
          <div>
            <label className="block text-xs uppercase tracking-wider text-white/60 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Lorde Harrington"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-[#C2A177] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-white/60 mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="client@residence.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-[#C2A177] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-white/60 mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-[#C2A177] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-white/60 mb-1.5">
              Interested Floor Tier
            </label>
            <input
              type="text"
              value={formData.preferredFloor}
              onChange={(e) => setFormData({ ...formData, preferredFloor: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-[#C2A177] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-white/60 mb-1.5">
              Message or Specific Inquiries (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Inquire about penthouse layouts, custom finish palettes, or private parking..."
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              className="w-full px-4 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-[#C2A177] text-sm resize-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="gap-2 bg-[#C2A177] text-black hover:bg-[#D5B78E]">
              <Send className="w-3.5 h-3.5" /> Submit Inquiry
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
