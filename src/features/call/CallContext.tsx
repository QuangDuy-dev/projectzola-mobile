import React, { createContext, useContext } from 'react';
import {
  useCallSignaling,
  UseCallSignalingReturn,
} from '@/hooks/useCallSignaling';
import { ActiveCallScreen } from './ActiveCallScreen';
import { IncomingCallModal } from './IncomingCallModal';

const CallContext = createContext<UseCallSignalingReturn | undefined>(undefined);

export function CallProvider({ children }: { children: React.ReactNode }) {
  const callSignaling = useCallSignaling();

  const isIncomingVisible = callSignaling.callState === 'RINGING_INCOMING';
  const isActiveVisible =
    callSignaling.callState === 'CALLING_OUTGOING' ||
    callSignaling.callState === 'CONNECTING' ||
    callSignaling.callState === 'CONNECTED' ||
    callSignaling.callState === 'ENDED';

  return (
    <CallContext.Provider value={callSignaling}>
      {children}

      {/* Incoming Call Modal */}
      <IncomingCallModal
        visible={isIncomingVisible}
        partnerInfo={callSignaling.partnerInfo}
        callType={callSignaling.callType}
        onAccept={callSignaling.acceptCall}
        onReject={callSignaling.rejectCall}
      />

      {/* Active / Outgoing Call Overlay */}
      <ActiveCallScreen
        visible={isActiveVisible}
        callState={callSignaling.callState}
        callType={callSignaling.callType}
        partnerInfo={callSignaling.partnerInfo}
        durationSeconds={callSignaling.durationSeconds}
        localStream={callSignaling.localStream}
        remoteStream={callSignaling.remoteStream}
        isMuted={callSignaling.isMuted}
        isVideoOff={callSignaling.isVideoOff}
        isMinimized={callSignaling.isMinimized}
        onEndCall={callSignaling.endCall}
        onToggleMute={callSignaling.toggleMute}
        onToggleVideo={callSignaling.toggleVideo}
        onSwitchCamera={callSignaling.switchCamera}
        onToggleMinimize={callSignaling.toggleMinimize}
      />
    </CallContext.Provider>
  );
}

export function useCall(): UseCallSignalingReturn {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
}
