import { useChain } from "./ChainContext";

export function ChainSwitcher() {
  const { chain, chains, setChainId } = useChain();

  return (
    <select
      value={chain.chain_id}
      onChange={(e) => setChainId(e.target.value)}
      style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #ddd" }}
      aria-label="Select chain"
    >
      {chains.map((c) => (
        <option key={c.chain_id} value={c.chain_id}>
          {c.pretty_name} ({c.chain_id})
        </option>
      ))}
    </select>
  );
}
