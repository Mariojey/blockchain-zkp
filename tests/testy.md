Do solidnego przetestowania randomScalar(q) wystarczy 5–6 konkretnych przypadków:

Zakres wartości [1, q - 1] (niezmiennik): Wielokrotne wywołanie (np. 100–200 razy) dla średniego i dużego q — każde losowanie musi być większe lub równe 1 i ostro mniejsze od q. Wyłapuje przypadkowe przepuszczenie zera albo przekroczenie górnej granicy.

Przypadek graniczny q = 2: Jedyna sytuacja, w której nie ma losowości — wynik musi zawsze wynosić dokładnie 1. Dobrze wyłapuje błędy o jeden (off-by-one) w warunkach nierówności.

Pokrycie całego zakresu dla małego q (np. q = 5): W kilkuset próbach powinny wypaść wszystkie dozwolone wartości (1, 2, 3, 4). Dzięki temu wiesz, że funkcja nie „ucina” którejś ze skrajnych wartości i nie zwraca stale tej samej liczby.

Unikalność dla kryptograficznego q (np. 256-bitowego): Kilkadziesiąt wywołań powinno dać same różne wyniki. Przy okazji weryfikuje to, czy funkcja faktycznie obsługuje duże BigInt-y i poprawnie przelicza byteLength bez przycinania bitów.

Granica niepełnego bajtu (np. q 9-bitowe lub 17-bitowe): Sprawdzenie liczby, która nie mieści się w idealnej wielokrotności 8 bitów — testuje, czy pętla odrzucająca (rejection sampling) poprawnie radzi sobie z nadmiarowymi bajtami.

Niepoprawne wejście (q = 1, q = 0, wartości ujemne): Funkcja powinna rzucić RangeError. (Ten test dopisz dopiero po dodaniu strażnika if (q <= 1n) w group.ts — w obecnej wersji kodu taki test zawiesi Vitest w nieskończonej pętli.)

Które z nich chcesz wrzucić jako pierwsze (albo czy dopisujesz najpierw walidację q <= 1n w group.ts)?

rollupProof.ts:
Funkcja która tworzy klucz publiczny, na podstawie sekretu:
    deriveOperatorPublicKey()
    Parametry: secretX: bigint, groupParams: GroupParams
    Zwraca bigint (taki ty jak modPowe)

Funkcja która tworzy paczkę danych, na podstawie klucza publicznego:
    createSimpleBatchProof()
    Parametry: group: GroupParams, secretX: bigint,, prevStateRoot: string, newStateRoot: string
    Zwraca SimpleBatchProof


Funkcja która weryfikuje paczkę:
    verifySimpleBatchProof()
    Parametry: SimpleBatchProof,group: GroupParams,publicY: bigint
    Zwraca true/false

computeStateRoot(accounts: AccountState[]): string

createBatchProof(input: CreateBatchProofInput): ZkBatchProof

verifyBatchProof(input: VerifyBatchProofInput): boolean

simulateBatchProof(input: SimulateBatchProofInput): ZkBatchProof

applyTransfer(accountsMap: Map<string, AccountState>, tx: TransferTx): void

sequenceBatch(input: SequenceBatchInput): SequencedBatchResult

verifyAndPrepareSettlement(input: VerifySettlementInput): SettlementPlan

src/db/rollupRepository.ts

getAllAccounts(clientOrPool): Promise<AccountState[]>

settleBatchInTx(client, params): Promise<{ batchId: number; newStateRoot: string }>

src/api/server.ts

buildServer(deps): FastifyInstance


