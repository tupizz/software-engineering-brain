# WELC Chapter 15: My Application Is All API Calls

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 199–208 (PDF 222–231)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch15-application-all-api-calls
- **Ledger Coverage:** 2 extracted, 0 merged, 0 skipped (2/2 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Applications built around platform or vendor APIs (J2EE, .NET, JavaMail) start deceptively simple ('just calling a few methods') and silently harden into untestable patchworks where design hints vanish and you don't own the API to rename or extend it. Nearly every API-heavy app still hides a computational core—like `MailingListServer`'s four responsibilities (`ListDriver`, `MailReceiver`, `MailForwarder`, `MailSender`) layered behind `MessageProcessor` and `MailService` (Figure 15.1). Break free using two complementary strategies—`Skin and Wrap the API` (small APIs, full library isolation) or `Responsibility-Based Extraction` (complex APIs like JavaMail's `final Session` with refactoring tools)—or combine both into a thin test wrapper plus a high-level domain facade.

## §15.1 · Why API-Intensive Apps Are Harder Than Homegrown Code & Finding the Computational Core (`MailingListServer`, Figure 15.1) (pp. 199–205)

> **Plain idea:** API-heavy apps are harder to refactor than homegrown legacy systems for two reasons: all you see are API calls (hiding structural hints), and you don't own the API to rename or extend it. Treat the tangled app (`MailingListServer`) as 'one big object', write a brief plain-English summary of its computational core, and separate its four hidden responsibilities (`ListDriver`, `MailReceiver`, `MailForwarder`, `MailSender`) behind two narrow interfaces (`MessageProcessor` and `MailService`, Figure 15.1).

**Build vs. Buy/Borrow & Why API-Intensive Systems Are Harder Than Homegrown Legacy Code (p. 199):** Teams adopting vendor libraries, open source, or platform frameworks (J2EE, .NET) skip tests initially because 'we are just calling a few simple methods.' Once the app grows into a patchwork of untestable calls, two forces make it harder than homegrown code: (1) **structural blindness**—all you see are API calls, so hints at good design vanish; (2) **lack of API ownership**—you cannot rename interfaces/classes/methods for clarity or add helper methods to library classes.

**Anatomy of `MailingListServer` (pp. 200–203):** Feathers walks through a ~130-line monolithic JavaMail `MailingListServer` (`SUBJECT_MARKER = "[list]"`, `LOOP_HEADER = "X-Loop"`, 8 CLI args, `HostInformation`, `FileRoster("roster.txt")`, POP3 `Session`/`Store`/`Folder("INBOX")`, `Thread.sleep`, `FetchProfile` with `ENVELOPE`/`FLAGS`/`"X-Mailer"`, `MimeMessage` forwarding, SMTP `Transport`, `Flags.Flag.DELETED`). At first glance it looks like pure JavaMail boilerplate, yet underneath sits a real computational core.

**Exposing the 4 Responsibilities & Architectural Layering (Figure 15.1, pp. 203–205):** Writing a brief plain-English description of what the program does exposes **4 distinct responsibilities (p. 203)**:
1. Receive incoming mail and feed it into the system -> `MailReceiver` (tied to JavaMail).
2. Send out mail messages -> `MailSender` (tied to JavaMail).
3. Build forwarded messages from the roster, subject marker & loop headers -> `MailForwarder` (uses JavaMail `Message` value types, yet runs cleanly under test using dummy messages + `FakeMailSender`).
4. Sleep periodically and wake up to poll -> `ListDriver` (completely mail-independent thread!).
Introducing two narrow interfaces—`MessageProcessor` and `MailService` (Figure 15.1)—creates architectural layering where core business logic (`MailForwarder`) executes headlessly under test. Feathers' mental shortcut (p. 205): imagine an API-heavy application as **'just one big object'** and apply Chapter 20's responsibility-separation heuristics!

### Principle: Treat an API-Dominated Application as 'One Big Object' and Peel Out Its Computational Core
- **Rule:** Write a 3-sentence plain-language summary of what the API-heavy app does to identify hidden domain responsibilities, then separate transport/API I/O from domain logic and scheduling behind narrow interfaces.
- **Rationale:** Almost every API-dominated monolith still contains real domain logic (`MailForwarder`) and orchestration (`ListDriver`) that become immediately testable once separated from vendor transport calls.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Gives the 2 reasons API-heavy systems are harder than homegrown code (structural blindness + lack of API ownership) (p. 199).
- Walks through full `MailingListServer` JavaMail code -> 4 responsibilities -> Figure 15.1 (`ListDriver`, `MailReceiver`, `MessageProcessor`, `MailForwarder`, `MailService`, `MailSender`) and the 'one big object' Ch. 20 tip (pp. 200–205).

**What we infer:**
- Even after extracting `MailForwarder`, keeping JavaMail's value-like `Message` parameter avoids premature over-wrapping while `FakeMailSender` breaks the live SMTP network side effect.

*The blueprint summarizes Feathers' exact 4-class, 2-interface decomposition of `MailingListServer` (pp. 203–204).*

### Worked Example (Created): Decomposing Monolithic `MailingListServer` into 4 Responsibilities + 2 Seams (Figure 15.1, pp. 203–204)
- **Scenario:** A single 130-line `MailingListServer` class mixes CLI parsing, `Thread.sleep` polling, POP3 `Store`/`Folder` fetching, subject/loop-header forwarding rules, and SMTP `Transport.sendMessage`.
- **Implementation:** Separate scheduling (`ListDriver`), POP3 intake (`MailReceiver`), domain forwarding (`MailForwarder` implementing `MessageProcessor`), and SMTP output (`MailSender` implementing `MailService`).

```text
// 4 Responsibilities + 2 Seam Interfaces (Figure 15.1):
// 1. ListDriver       -> polling/sleep loop (mail-independent)
// 2. MailReceiver     -> POP3 Store/Folder intake -> calls MessageProcessor
// 3. MailForwarder    -> implements MessageProcessor; roster/subject/X-Loop rules -> calls MailService
// 4. MailSender       -> implements MailService; SMTP Session/Transport output
// Tests invoke MailForwarder directly with dummy Message + FakeMailSender!
```

- **Outcome:** Reveals clean architectural layering and lets core forwarding rules run in millisecond unit tests without POP3/SMTP servers.

### How to Apply
1. Write a brief plain-English summary of what the API-heavy application does to expose its hidden computational core.
2. Treat the monolithic script/class as 'one big object' and list its distinct responsibilities (separating API I/O from domain transformation and scheduling).
3. Sketch the target interfaces (`MessageProcessor`, `MailService`) before choosing how to physically cut the API boundary.
- **Where to use:** J2EE/.NET/cloud-SDK/messaging glue applications where business logic is buried inside thick vendor API calls.
- **When NOT to use:** Do not invent artificial domain classes for genuinely trivial 10-line glue scripts that have zero branching or business logic.
- **Verification:** Core domain transformation (`MailForwarder`) and scheduling (`ListDriver`) are clearly distinguished from vendor transport classes (`MailReceiver`, `MailSender`).

### Trade-Offs & Common Mistakes
- **Wrap value-like API types (`Message`) immediately vs. keep them as parameters in the extracted core?** Keeping passive value-like API objects (`Message`) in `MailForwarder` while faking active I/O services (`MailService`) gets tests running far faster; wrap the data type later only if vendor independence becomes urgent.
- [Anti-pattern] Skipping tests on an API-heavy app because 'it is just a few simple library calls', until it turns into an untestable monolith.
- [Anti-pattern] Assuming an API-dominated application has no separable computational core and giving up on isolating domain rules (`MailForwarder`) and scheduling (`ListDriver`).

### Links
- [extends] **legacy-code/big-class-responsibilities**: Applies Chapter 20's responsibility-separation heuristics by treating the entire API-heavy application as 'one big object' (p. 205).

- **Search terms:** My Application Is All API Calls build buy borrow MailingListServer JavaMail ListDriver MailReceiver MessageProcessor MailForwarder MailService MailSender FakeMailSender computational core one big object

---

## §15.2 · Choosing Between `Skin and Wrap the API` and `Responsibility-Based Extraction` (`MailSender`) + Two-Layer Hybrid Wrapping (pp. 205–208)

> **Plain idea:** Two complementary strategies break API coupling: **`Skin and Wrap the API`** mirrors a small API with thin interfaces/wrappers (using `Preserve Signatures`) to isolate third-party libraries completely, whereas **`Responsibility-Based Extraction`** carves out higher-level domain classes (`MailSender`) directly when the API is complex (like JavaMail's `final Session` -> `Transport`) and you have safe extraction support. Many teams combine both—layering a thin testability wrapper underneath a cleaner high-level responsibility wrapper.

**Approach 1 — `Skin and Wrap the API` (pp. 205, 207):** Create interfaces mirroring the API closely (`Preserve Signatures`, p. 312) and production wrappers delegating to the real API, swapping in fakes for tests. Leaves zero direct dependencies on the third-party API (only a thin delegation layer stays untested). **Why `MailingListServer` is a poor candidate (p. 205):** JavaMail is relatively complex AND `Session` is **`final` in Java** (cannot be subclassed) while acting as the factory for `Transport` (`Session.getDefaultInstance(props, null).getTransport("smtp")`)—though without refactoring tools, skinning could still be the safest path. **Best when (pp. 206–207):** (a) the API is relatively small; (b) you want complete separation from a third-party library (Ch. 14); (c) you have no tests and cannot test through the API.

**Approach 2 — `Responsibility-Based Extraction` (pp. 206–207):** Identify higher-level responsibilities and extract methods/classes directly—e.g., extracting `MailSender(HostInformation, Roster)` with `public void sendMessage(Message)` and `private Session getSMTPSession()`. **Best when (p. 207):** (a) the API is more complicated; (b) you have a safe automated `Extract Method` tool or strong confidence extracting by hand. **Trade-off (p. 207):** extracting a clean high-level method can bundle a bit of your own logic inside the API-coupled class where it stays harder to test.

**Two-Layer Hybrid Wrapper Pattern (p. 207):** Feathers highlights that the two approaches are not mutually exclusive: many teams place a **thin wrapper** around the raw API for testability underneath a **higher-level responsibility wrapper** that presents a cleaner domain interface to the rest of the application.

### Principle: Match API Isolation Strategy to API Complexity and Tooling—or Layer Both Wrappers
- **Rule:** Use Skin and Wrap the API for small APIs requiring total vendor isolation (or lacking safe refactoring tools); use Responsibility-Based Extraction for complex APIs with safe extraction support; layer both when you need full testability AND a clean domain facade.
- **Rationale:** Picking the wrong technique wastes effort—skinning a giant `final`-heavy SDK stalls progress, while coarse extraction without tests risks silent regressions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines `Skin and Wrap the API` with `Preserve Signatures (312)` and explains why JavaMail's complexity + `final Session` make `MailingListServer` a poor skinning candidate (pp. 205, 207).
- Walks through `Responsibility-Based Extraction` yielding `MailSender` + `getSMTPSession()`, lists exact selection bullets for both approaches, and recommends the two-layer hybrid wrapper (pp. 206–207).

**What we infer:**
- The two-layer hybrid maps directly to modern hexagonal architecture: a thin adapter mirroring the external SDK beneath a domain-oriented port.

*The code reproduces Feathers' exact `MailSender` Responsibility-Based Extraction from p. 206.*

### Worked Example (Created): Responsibility-Based Extraction of `MailSender` from Monolithic `MailingListServer` (p. 206)
- **Scenario:** `MailingListServer.doMessage()` mixes subject tagging, loop headers, roster filtering, and raw JavaMail SMTP `Session`/`Transport` calls (`Session` is `final`, defeating naive skinning).
- **Implementation:** Extract the SMTP-sending responsibility into `MailSender implements MailService` with `sendMessage(Message)` and private `getSMTPSession()`, allowing `MailForwarder` to be unit-tested with `FakeMailSender`.

```text
public class MailSender implements MailService {
    private HostInformation host;
    private Roster roster;
    public MailSender(HostInformation host, Roster roster) { this.host = host; this.roster = roster; }
    public void sendMessage(Message message) throws Exception {
        Transport transport = getSMTPSession().getTransport("smtp");
        transport.connect(host.smtpHost, host.smtpUser, host.smtpPassword);
        transport.sendMessage(message, roster.getAddresses());
    }
    private Session getSMTPSession() {
        Properties props = new Properties();
        props.put("mail.smtp.host", host.smtpHost);
        return Session.getDefaultInstance(props, null);
    }
}
```

- **Outcome:** Peels live SMTP transport out of forwarding logic so `MailForwarder` runs headlessly in JUnit against `FakeMailSender`.

### How to Apply
1. Evaluate API surface size, `final`/factory chains, vendor-independence goals, and whether you have safe automated `Extract Method`.
2. Choose `Skin and Wrap the API` (`Preserve Signatures`) for small APIs or full vendor isolation, OR `Responsibility-Based Extraction` for complex APIs like JavaMail.
3. If the extracted responsibility class still contains non-trivial logic intertwined with API calls, place a thin testability wrapper underneath it (two-layer hybrid).
- **Where to use:** Any boundary where legacy code calls complex vendor SDKs (JavaMail, JDBC, cloud clients, messaging brokers) or small third-party libraries.
- **When NOT to use:** Avoid manually skinning a massive complex API with `final` factory chains (`Session` -> `Transport`) when Responsibility-Based Extraction isolates the boundary in one clean interface.
- **Verification:** Core domain classes call only project-owned interfaces (`MailService`) and pass unit tests with in-memory fakes (`FakeMailSender`) without hitting external services.

### Trade-Offs & Common Mistakes
- **Skin and Wrap the API vs. Responsibility-Based Extraction?** Skin and Wrap is more boilerplate yet removes 100% of direct vendor dependencies and maximizes test coverage (leaving only thin delegation untested); Responsibility-Based Extraction handles complex APIs faster with cleaner high-level interfaces, at the risk of leaving some logic bundled inside the API wrapper.
- [Anti-pattern] Trying to mirror every class of a giant `final`-heavy SDK via Skin and Wrap when a 1-method `MailService` responsibility interface suffices.
- [Anti-pattern] Applying Responsibility-Based Extraction blindly without safe refactoring tools or tests when a small API could be skinned cleanly with `Preserve Signatures`.

### Links
- [extends] **legacy-code/dependencies-on-libraries**: Operationalizes Chapter 14's warning against littered library calls and `final`/singleton locks into two concrete refactoring patterns.

- **Search terms:** Skin and Wrap the API Responsibility-Based Extraction MailSender getSMTPSession final Session Preserve Signatures two-layer hybrid wrapper API complexity selection criteria

---

## All 1 Inspected Figures (Original Redraws)

### Figure 15.1 (p. 204, PDF 227) — A Better Mailing List Server (4 Classes + 2 Interfaces)
- **What it shows:** Layered UML diagram splitting `MailingListServer` into 4 concrete classes and 2 interfaces: `ListDriver (+ run(), - sleep(), - checkForMail())` -> `MailReceiver (+ checkForMail(), - processMessages(Message[]))` -> `«interface» MessageProcessor (+ processMessages(Message))` <-.- `MailForwarder (+ processMessage(Message), - createForwardMessage(Message) : Message)` -> `«interface» MailService (+ sendMessage(Message))` <-.- `MailSender (+ sendMessage(Message))`.
- **How to read:** Follow the flow from top-left `ListDriver` -> `MailReceiver` -> `MessageProcessor` (`MailForwarder`) -> `MailService` (`MailSender`): the two green interfaces isolate `MailForwarder` so tests substitute `FakeMailSender`.
- **Key insight:** Breaking an API-heavy monolith into four focused classes separated by two narrow interfaces naturally creates architectural layering and isolates the testable core.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-15-1.svg

```text
[ListDriver] -> [MailReceiver] -> <<interface>> MessageProcessor
                                             ^
                                             : (implements)
<<interface>> MailService <--- [MailForwarder]
        ^
        : (implements)
  [MailSender]
```
