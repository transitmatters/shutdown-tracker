import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import { CheckIcon, DocumentDuplicateIcon } from '@heroicons/react/16/solid';
import React, { useState } from 'react';
import { useCopyToClipboard } from 'usehooks-ts';

const CALENDAR_URL = 'https://shutdowns.labs.transitmatters.org/calendar';

interface SubscribeModalProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

const SubscribeModal: React.FC<SubscribeModalProps> = ({ isOpen, setIsOpen }) => {
  const [, copy] = useCopyToClipboard();
  const [copied, setCopied] = useState(false);

  const closeModal = () => {
    setIsOpen(false);
    setCopied(false);
  };

  return (
    <Transition appear show={isOpen}>
      <Dialog className="relative z-20" onClose={closeModal}>
        <TransitionChild
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50" />
        </TransitionChild>
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-end justify-center p-4 sm:items-center">
            <TransitionChild
              enter="ease-out duration-200"
              enterFrom="opacity-0 translate-y-2"
              enterTo="opacity-100 translate-y-0"
              leave="ease-in duration-150"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <DialogPanel className="w-full max-w-lg rounded-xl border-[1.5px] border-ink bg-paper p-6 text-ink shadow-[0_12px_40px_rgba(0,0,0,0.25)]">
                <DialogTitle as="h2" className="text-section font-extrabold">
                  Subscribe to the shutdown calendar
                </DialogTitle>
                <p className="mt-2 text-body text-mute">
                  Add this link to your calendar app as a subscription (in most apps, “Add calendar
                  from URL”). It updates automatically as the schedule changes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    copy(CALENDAR_URL);
                    setCopied(true);
                  }}
                  className="mt-5 flex w-full items-center justify-between gap-3 rounded-lg border-[1.5px] border-rule bg-wash px-4 py-3 text-left text-meta transition-colors hover:border-ink"
                >
                  <span className="truncate">{CALENDAR_URL}</span>
                  <span className="flex shrink-0 items-center gap-1.5 font-bold">
                    {copied ? (
                      <CheckIcon className="h-4 w-4" />
                    ) : (
                      <DocumentDuplicateIcon className="h-4 w-4" />
                    )}
                    {copied ? 'Copied' : 'Copy'}
                  </span>
                </button>
                <button
                  type="button"
                  className="mt-4 w-full rounded-full bg-ink px-4 py-2.5 text-meta font-bold text-paper"
                  onClick={closeModal}
                >
                  Done
                </button>
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export const CalendarSubscribeButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex h-10 items-center gap-2 rounded-full border-[1.5px] border-ink px-4 text-meta font-bold transition-colors hover:bg-ink hover:text-paper"
      >
        <CalendarDaysIcon className="h-5 w-5" strokeWidth={2} />
        Subscribe
      </button>
      <SubscribeModal isOpen={isOpen} setIsOpen={setIsOpen} />
    </>
  );
};
