import { Connection, PublicKey } from '@solana/web3.js'

const ACCOUNT = '4hS8V48VXe2J3fm2N4SwPh7oS4JGLeobh3DacbxziPGY'

async function checkOwner() {
    const connection = new Connection('https://api.mainnet-beta.solana.com')
    const info = await connection.getAccountInfo(new PublicKey(ACCOUNT))

    console.log('Account:', ACCOUNT)
    console.log('Owner:', info?.owner.toBase58())
}

checkOwner()
