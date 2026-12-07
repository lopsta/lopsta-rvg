import {
  Box,
  Button,
  Chip,
  Divider,
  InputAdornment,
  List,
  ListItemButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useBilling } from "../state/BillingContext.js";
import { CreateIcon, SearchIcon } from "../../../icons/index.js";
import { entryTitle, dateLabel, stages, owiStages } from "../model/rvg.js";
/** Master list of original package log records. */
export function ComplexList() {
  const { workspace, graphView, activeId, setActiveId, setDialog, filter, setFilter, formDirty } =
    useBilling();
  return (
    <Box
      component="aside"
      aria-label="Abrechnungspositionen"
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        bgcolor: "background.paper",
        borderRight: 1,
        borderColor: "divider",
      }}
    >
      <Stack
        direction="row"
        sx={[
          {
            justifyContent: "space-between",
            alignItems: "center",
          },
          {
            p: 2,
          },
        ]}
      >
        <Typography variant="subtitle2">Positionen</Typography>
        <Chip size="small" label={workspace.entries.length} />
      </Stack>
      <Box
        sx={{
          px: 2,
          pb: 1.5,
        }}
      >
        <TextField
          size="small"
          fullWidth
          placeholder="suchen …"
          aria-label="suchen"
          value={filter.query}
          onChange={(e) =>
            setFilter({
              ...filter,
              query: e.target.value,
            })
          }
          slotProps={{
            htmlInput: { "aria-label": "suchen" },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon size={18} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
      <Divider />
      <List
        sx={{
          flex: 1,
          overflowY: "auto",
          p: 1,
        }}
      >
        {graphView.nodes.map((node, index) => (
          <ListItemButton
            key={node.id}
            selected={activeId === node.id}
            disabled={formDirty && activeId !== node.id}
            onClick={() => setActiveId(node.id)}
            sx={{
              alignItems: "flex-start",
              borderRadius: 1,
              mb: 0.5,
              py: 1.5,
              border: 1,
              borderColor: activeId === node.id ? "primary.light" : "transparent",
              "&.Mui-selected": {
                bgcolor: "primary.light",
              },
            }}
          >
            <Typography
              variant="caption"
              sx={{
                width: 27,
                mt: 0.2,
                flexShrink: 0,
                color: activeId === node.id ? "primary.main" : "text.disabled",
                fontWeight: 700,
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </Typography>
            <Box
              sx={{
                minWidth: 0,
              }}
            >
              <Typography variant="subtitle2">{entryTitle(node.source)}</Typography>
              <Typography variant="caption" color="text.secondary" component="div">
                {node.source.META["type-of-data"] === "001"
                  ? "Einmalige Einarbeitung"
                  : (node.normalized.caseType === "102" ? owiStages : stages)[
                      node.normalized.stage
                    ]}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {dateLabel(node.normalized.start)}
              </Typography>
            </Box>
          </ListItemButton>
        ))}
        {!graphView.nodes.length && (
          <Typography
            sx={{
              p: 2,
            }}
            color="text.secondary"
          >
            Keine Position gefunden.
          </Typography>
        )}
      </List>
      <Box
        sx={{
          p: 2,
          borderTop: 1,
          borderColor: "divider",
        }}
      >
        <Button
          fullWidth
          variant="outlined"
          startIcon={<CreateIcon size={18} />}
          disabled={formDirty}
          onClick={() => setDialog("new-complex")}
        >
          Position hinzufügen
        </Button>
      </Box>
    </Box>
  );
}
