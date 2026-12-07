import { Box, List, ListItemButton, Typography } from "@mui/material";
import { Link, useSearchParams } from "react-router-dom";
import { helpTopics } from "./helpTopics.js";

export function HelpPage() {
  const [params] = useSearchParams();
  const topic = helpTopics.find(({ id }) => id === params.get("thema")) ?? helpTopics[0];
  return (
    <Box sx={{ display: "flex", flex: 1, minHeight: 0, bgcolor: "background.paper" }}>
      <Box
        component="nav"
        aria-label="Inhaltsverzeichnis"
        sx={{
          width: { xs: 208, lg: 264 },
          flexShrink: 0,
          overflowY: "auto",
          p: 2,
          borderRight: 1,
          borderColor: "divider",
          bgcolor: "background.default",
        }}
      >
        <Typography variant="h1" sx={{ mb: 2 }}>
          Hilfe
        </Typography>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Inhaltsverzeichnis
        </Typography>
        <List component="div" disablePadding>
          {helpTopics.map(({ id, title }) => (
            <ListItemButton
              key={id}
              component={Link}
              to={{ search: "?thema=" + id }}
              selected={topic.id === id}
              aria-current={topic.id === id ? "page" : undefined}
              sx={{ borderRadius: 1, py: 1, px: 1.5, typography: "body2" }}
            >
              {title}
            </ListItemButton>
          ))}
        </List>
      </Box>
      <Box
        component="article"
        key={topic.id}
        aria-labelledby="help-title"
        tabIndex={0}
        sx={{ flex: 1, overflowY: "auto", p: { xs: 3, lg: 5 } }}
      >
        <Box sx={{ maxWidth: "73ch" }}>
          <Typography id="help-title" component="h2" variant="h1">
            {topic.title}
          </Typography>
          <Typography sx={{ mt: 1.5, mb: 3, color: "text.secondary" }}>{topic.intro}</Typography>
          {topic.sections.map(([heading, ...paragraphs]) => (
            <Box component="section" key={heading} sx={{ mb: 3 }}>
              <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
                {heading}
              </Typography>
              {paragraphs.map((paragraph) => (
                <Typography key={paragraph} sx={{ mb: 1, lineHeight: 1.65 }}>
                  {paragraph}
                </Typography>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
