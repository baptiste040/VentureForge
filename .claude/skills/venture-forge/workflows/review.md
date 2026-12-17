# Workflow: review

Argument after `review`: `product` | `architecture` | `features` | `code` | `security` | `demo` | `competitive` | `strategy`. If none, ask which (or infer from context). Mapping of agents and outputs: `methodology/product-engineering.md` §7.

1. Load the relevant strategic context only.
2. Invoke the mapped agent(s); for `code` and `security`, also run the project's tests/linters yourself.
3. Read the result critically; distinguish blocking issues from suggestions.
4. Tell the user: verdict, the top issues with trade-offs, recommended action. Proportionality: do not turn small findings into process.
5. Significant decisions → `vf decide`. Checkpoint.

A **feature request** from the user mid-development ("add X") is a `features` review for that one feature: quick verdict (do now / do smaller / later / don't) with the reason, then proceed as the user decides.
