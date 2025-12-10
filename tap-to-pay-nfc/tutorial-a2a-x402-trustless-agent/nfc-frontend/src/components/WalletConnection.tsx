import { useEffect } from 'react';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { useWallet } from '../hooks/useWallet';
import { hederaTestnet, hederaMainnet } from '../config/wagmi';

export function WalletConnection() {
  const { address, isConnected: isWagmiConnected, connector, chainId } = useAccount();
  const { connect, connectors, isPending, error: wagmiError } = useConnect();
  const { disconnect: wagmiDisconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  
  // Get target chain from environment
  const network = ((import.meta as any).env?.VITE_HEDERA_NETWORK || 'testnet') as 'testnet' | 'mainnet';
  const targetChain = network === 'testnet' ? hederaTestnet : hederaMainnet;

  // Auto-switch to Hedera chain when connected to wrong chain
  useEffect(() => {
    if (isWagmiConnected && chainId && chainId !== targetChain.id && connector) {
      console.log(`Auto-switching from chain ${chainId} to ${targetChain.id}`);
      try {
        switchChain({ chainId: targetChain.id });
      } catch (error: any) {
        console.warn('Auto chain switch failed:', error);
      }
    }
  }, [isWagmiConnected, chainId, targetChain.id, switchChain, connector]);
  
  const { 
    isConnected: isCustomConnected, 
    wallet, 
    error: customError, 
    providerName,
    connectWithProvider, 
    disconnect: customDisconnect,
    availableProviders 
  } = useWallet();

  const handleConnectWallet = () => {
    console.log('=== Connect Wallet (MetaMask) ===');
    console.log('Available connectors:', connectors.map(c => ({ id: c.id, name: c.name, ready: c.ready })));
    
    // Find MetaMask connector - try multiple ways
    let metaMaskConnector = connectors.find(c => c.id === 'metaMask');
    if (!metaMaskConnector) {
      metaMaskConnector = connectors.find(c => c.name.toLowerCase().includes('metamask'));
    }
    // Also try injected connector (MetaMask might be detected as injected)
    if (!metaMaskConnector) {
      metaMaskConnector = connectors.find(c => c.id === 'injected' && window.ethereum?.isMetaMask);
    }
    
    if (!metaMaskConnector) {
      console.error('MetaMask connector not found');
      console.log('Available connectors:', connectors);
      console.log('window.ethereum:', window.ethereum);
      
      if (!window.ethereum) {
        alert('MetaMask not detected. Please install MetaMask extension and refresh the page.');
      } else {
        alert('MetaMask detected but connector not found. Trying to connect directly...');
        // Try to connect directly via window.ethereum
        handleDirectMetaMaskConnect();
      }
      return;
    }

    // Try to connect even if not ready - wagmi might handle it
    try {
      console.log('Connecting to MetaMask...', {
        id: metaMaskConnector.id,
        name: metaMaskConnector.name,
        ready: metaMaskConnector.ready,
      });
      
      // This should trigger the MetaMask popup
      // Note: Even if ready is false, we try to connect - MetaMask might prompt
      connect({ connector: metaMaskConnector });
      
      console.log('MetaMask connection initiated. Check for popup.');
    } catch (error: any) {
      console.error('Error connecting to MetaMask:', error);
      // If wagmi connect fails, try direct connection
      if (window.ethereum?.isMetaMask) {
        console.log('Falling back to direct MetaMask connection...');
        handleDirectMetaMaskConnect();
      } else {
        alert(`Failed to connect: ${error?.message || 'Unknown error'}`);
      }
    }
  };

  const handleDirectMetaMaskConnect = async () => {
    if (!window.ethereum?.isMetaMask) {
      alert('MetaMask not detected. Please install MetaMask extension.');
      return;
    }

    try {
      console.log('Connecting directly to MetaMask via window.ethereum...');
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      console.log('MetaMask accounts:', accounts);
      
      if (accounts && accounts.length > 0) {
        // After direct connection, try to connect via wagmi again
        const injectedConnector = connectors.find(c => c.id === 'injected');
        if (injectedConnector) {
          connect({ connector: injectedConnector });
        } else {
          alert('Connected to MetaMask, but wagmi connector not available. Please refresh the page.');
        }
      }
    } catch (error: any) {
      console.error('Direct MetaMask connection failed:', error);
      if (error.code === 4001) {
        alert('MetaMask connection rejected by user.');
      } else {
        alert(`Failed to connect: ${error?.message || 'Unknown error'}`);
      }
    }
  };

  const handleHashPackConnect = async () => {
    const hashpackProvider = availableProviders.find(p => p.name === 'HashPack');
    if (hashpackProvider) {
      await connectWithProvider(hashpackProvider);
    }
  };

  const handleDisconnect = () => {
    if (isWagmiConnected) {
      wagmiDisconnect();
    }
    if (isCustomConnected) {
      customDisconnect();
    }
  };

  const isConnected = isWagmiConnected || isCustomConnected;
  const displayAddress = address || wallet?.accountId || '';
  const displayProvider = connector?.name || providerName || 'Unknown';

  if (isConnected) {
    return (
      <div className="wallet-connected">
        <div className="wallet-info">
          <h3>Wallet Connected</h3>
          <p><strong>Provider:</strong> {displayProvider}</p>
          <p><strong>Address:</strong> {displayAddress}</p>
          {chainId && (
            <p><strong>Chain ID:</strong> {chainId} {chainId !== targetChain.id && '(Switch to Hedera)'}</p>
          )}
          {wallet?.publicKey && (
            <p><strong>Public Key:</strong> {wallet.publicKey.substring(0, 20)}...</p>
          )}
        </div>
        <button onClick={handleDisconnect} className="btn-disconnect">
          Disconnect
        </button>
      </div>
    );
  }

  const error = wagmiError?.message || customError;

  return (
    <div className="wallet-connection">
      <h2>Connect Wallet</h2>
      {error && <div className="error">{error}</div>}
      
      <div className="wallet-providers">
        {/* Single Connect Wallet button for MetaMask */}
        <button
          onClick={handleConnectWallet}
          disabled={isPending || isSwitching}
          className="btn-wallet btn-connect-wallet"
        >
          <span className="wallet-icon">🦊</span>
          <span className="wallet-name">
            {isPending || isSwitching ? 'Connecting...' : 'Connect Wallet'}
          </span>
        </button>

        {/* HashPack (custom provider) - optional */}
        {availableProviders
          .filter(p => p.name === 'HashPack')
          .map((provider) => (
            <button
              key={provider.name}
              onClick={handleHashPackConnect}
              className="btn-wallet btn-hashpack"
            >
              <span className="wallet-icon">🔷</span>
              <span className="wallet-name">Connect {provider.name}</span>
            </button>
          ))}

        {connectors.length === 0 && (
          <div className="no-wallets">
            <p>MetaMask not detected.</p>
            <p className="hint">Please install MetaMask extension and refresh the page.</p>
          </div>
        )}
      </div>
    </div>
  );
}

