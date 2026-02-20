<<<<<<< HEAD
// Placeholder for future multi-chain support
export function connectWallet() { return null; }
export function getBalance() { return 0; }
export function buyToken() { return null; }
export function sellToken() { return null; } 
=======
import { ethers } from 'ethers';

export async function connectBaseWallet() {
  if (!window.ethereum) throw new Error('MetaMask not found');
  await window.ethereum.request({ method: 'eth_requestAccounts' });
  const provider = new ethers.providers.Web3Provider(window.ethereum);
  const signer = provider.getSigner();
  return { provider, signer };
}

export async function getBaseBalance(address) {
  const provider = new ethers.providers.Web3Provider(window.ethereum);
  return ethers.utils.formatEther(await provider.getBalance(address));
}

export async function sendBaseTx(to, value) {
  const { signer } = await connectBaseWallet();
  const tx = await signer.sendTransaction({ to, value: ethers.utils.parseEther(value) });
  return tx;
}
>>>>>>> 4575f5c7a611aed10c8647412dd320e2151aabac
